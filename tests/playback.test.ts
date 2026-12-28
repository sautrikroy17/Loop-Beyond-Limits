import { beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(()=>({recs:vi.fn(),send:vi.fn(),channels:[] as any[],remove:vi.fn()}));
vi.mock("@/functions/search",()=>({getRecommendationsFn:mock.recs}));
vi.mock("sonner",()=>({toast:{success:vi.fn()}}));
vi.mock("../src/lib/supabase/client",()=>({supabase:{
  channel:(name:string)=>{
    const ch={name,handler:null as any,status:null as any,send:mock.send,
      on:(_type:any,_filter:any,cb:any)=>{ch.handler=cb;return ch;},
      subscribe:(cb:any)=>{ch.status=cb;return ch;}};
    mock.channels.push(ch);return ch;
  },
  removeChannel:mock.remove,
}}));
import { usePlayback, type Track } from "../src/hooks/usePlayback";
import { initPlaybackSync, stopPlaybackSync } from "../src/lib/supabase/playbackSync";
const track=(id:string):Track=>({id,title:id,artist:"artist",albumArt:""});
beforeEach(()=>{
  stopPlaybackSync();mock.channels.length=0;mock.send.mockReset().mockResolvedValue("ok");mock.recs.mockReset().mockResolvedValue([]);
  usePlayback.setState({currentTrack:null,queue:[],history:[],isAutoplay:false,isPlaying:false,progress:0,isAutoQueuing:false,repeatMode:"none",isShuffle:false});
});
describe("playback state",()=>{
  it("moves between queued tracks",async()=>{usePlayback.setState({currentTrack:track("a"),queue:[track("b")]});await usePlayback.getState().nextTrack();expect(usePlayback.getState().currentTrack?.id).toBe("b");});
  it("supports pause for the sleep timer",()=>{usePlayback.setState({isPlaying:true});usePlayback.getState().pause();expect(usePlayback.getState().isPlaying).toBe(false);});
  it("preserves a manually set album queue",async()=>{ usePlayback.setState({isAutoplay:false});usePlayback.getState().playTrack(track("first"));usePlayback.getState().setQueue([track("second")]);expect(usePlayback.getState().queue.map(t=>t.id)).toEqual(["second"]); });
  it("ignores invalid queue indices",()=>{usePlayback.setState({queue:[track("a")]});usePlayback.getState().reorderQueue(2,0);expect(usePlayback.getState().queue.map(x=>x.id)).toEqual(["a"]);});
  it("reorders valid queue positions",()=>{usePlayback.setState({queue:[track("a"),track("b")]});usePlayback.getState().reorderQueue(0,1);expect(usePlayback.getState().queue.map(x=>x.id)).toEqual(["b","a"]);});
  it("ignores stale autocomplete after track switch",async()=>{
    let resolve!:(value:Track[])=>void;mock.recs.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
    usePlayback.setState({isAutoplay:true});usePlayback.getState().playTrack(track("old"));
    usePlayback.setState({isAutoplay:false});usePlayback.getState().playTrack(track("new"));
    resolve([track("stale")]);await Promise.resolve();await Promise.resolve();
    expect(usePlayback.getState().queue).toEqual([]);
  });
  it("deduplicates recommendation responses against current queue",async()=>{
    let resolve!:(value:Track[])=>void;mock.recs.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
    usePlayback.setState({isAutoplay:true});usePlayback.getState().playTrack(track("a"));usePlayback.getState().addToQueue(track("b"));
    resolve([track("b"),track("c"),track("c")]);await vi.waitFor(()=>expect(usePlayback.getState().queue.map(x=>x.id)).toEqual(["b","c"]));
  });
});
describe("cross-device sync using a simulated transport",()=>{
  it("initialization is idempotent",()=>{initPlaybackSync("one");initPlaybackSync("one");expect(mock.channels).toHaveLength(1);});
  it("switching users removes old subscriptions",()=>{
    initPlaybackSync("one");const old=mock.channels[0];initPlaybackSync("two");
    old.handler({payload:{type:"SYNC_STATE",deviceId:"remote",track:track("old")}});
    expect(usePlayback.getState().currentTrack).toBeNull();
    usePlayback.getState().addToQueue(track("new"));expect(mock.send).toHaveBeenCalledTimes(1);
  });
  it("applies remote state without broadcasting an echo",()=>{
    initPlaybackSync("one");mock.channels[0].handler({payload:{type:"SYNC_STATE",deviceId:"remote",track:track("x"),progress:5}});
    expect(usePlayback.getState().currentTrack?.id).toBe("x");expect(usePlayback.getState().progress).toBe(5);expect(mock.send).not.toHaveBeenCalled();
  });
  it("local changes immediately after a remote event still broadcast",()=>{
    initPlaybackSync("one");mock.channels[0].handler({payload:{type:"SYNC_STATE",deviceId:"remote",track:track("x")}});
    usePlayback.getState().addToQueue(track("local"));expect(mock.send).toHaveBeenCalledOnce();
  });
  it("accepts explicit cleared track and an empty queue",()=>{
    initPlaybackSync("one");usePlayback.setState({currentTrack:track("x"),queue:[track("b")]});
    mock.channels[0].handler({payload:{type:"SYNC_STATE",deviceId:"remote",track:null,queue:[]}});
    expect(usePlayback.getState().currentTrack).toBeNull();expect(usePlayback.getState().queue).toEqual([]);
  });
  it("ignores malformed remote data",()=>{
    initPlaybackSync("one");mock.channels[0].handler({payload:null});mock.channels[0].handler({payload:{type:"SYNC_STATE",deviceId:"remote",queue:"bad"}});
    expect(usePlayback.getState().queue).toEqual([]);
  });
  it("stops broadcasting after sign out",()=>{initPlaybackSync("one");stopPlaybackSync();mock.send.mockClear();usePlayback.getState().addToQueue(track("a"));expect(mock.send).not.toHaveBeenCalled();});
});
