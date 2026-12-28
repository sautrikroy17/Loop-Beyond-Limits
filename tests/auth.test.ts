import { beforeEach, afterEach, it, expect, vi } from "vitest";
const mock=vi.hoisted(()=>({getSession:vi.fn(),listener:null as any,unsubscribe:vi.fn(),init:vi.fn(),stop:vi.fn(),clear:vi.fn(),load:vi.fn()}));
vi.mock("@/lib/supabase/client",()=>({supabase:{auth:{
  getSession:mock.getSession,
  onAuthStateChange:(cb:any)=>{mock.listener=cb;return {data:{subscription:{unsubscribe:mock.unsubscribe}}};}
}}}));
vi.mock("../src/hooks/useUserProfile",()=>({useUserProfile:{getState:()=>({loadFromCloud:mock.load,clearLocalData:mock.clear})}}));
vi.mock("@/functions/profile",()=>({loadProfileFn:vi.fn()}));
vi.mock("@/lib/supabase/playbackSync",()=>({initPlaybackSync:mock.init,stopPlaybackSync:mock.stop}));
vi.mock("@/lib/supabase/realtimeSync",()=>({initRealtimeSync:vi.fn(),stopRealtimeSync:vi.fn()}));
import {initAuthListener,useAuth} from "../src/hooks/useAuth";
const session=(id:string)=>({user:{id,user_metadata:{}},access_token:"fixture"});
let cleanup:()=>void;
beforeEach(()=>{mock.getSession.mockReset();mock.init.mockClear();mock.stop.mockClear();mock.clear.mockClear();mock.unsubscribe.mockClear();useAuth.setState({user:null,session:null,isLoading:true,isLoggedIn:false});});
afterEach(()=>cleanup?.());
it("sets initial authenticated user",async()=>{
  mock.getSession.mockResolvedValue({data:{session:session("one")}});cleanup=initAuthListener();
  await vi.waitFor(()=>expect(useAuth.getState().user?.id).toBe("one"));
  await vi.waitFor(()=>expect(mock.init).toHaveBeenCalledWith("one"));
});
it("clears session and playback on sign out",async()=>{
  mock.getSession.mockResolvedValue({data:{session:session("one")}});cleanup=initAuthListener();
  await vi.waitFor(()=>expect(useAuth.getState().user?.id).toBe("one"));
  mock.listener("SIGNED_OUT",null);
  expect(useAuth.getState().isLoggedIn).toBe(false);
  await vi.waitFor(()=>expect(mock.stop).toHaveBeenCalledOnce());
});
it("ignores stale initial lookup after a new auth event",async()=>{
  let resolve!:(value:any)=>void;mock.getSession.mockReturnValue(new Promise(r=>{resolve=r;}));cleanup=initAuthListener();
  mock.listener("SIGNED_IN",session("new"));resolve({data:{session:session("old")}});
  await vi.waitFor(()=>expect(mock.init).toHaveBeenCalledWith("new"));
  expect(useAuth.getState().user?.id).toBe("new");expect(mock.init).not.toHaveBeenCalledWith("old");
});
it("ignores initial lookup after cleanup",async()=>{
  let resolve!:(value:any)=>void;mock.getSession.mockReturnValue(new Promise(r=>{resolve=r;}));cleanup=initAuthListener();
  cleanup();resolve({data:{session:session("old")}});await Promise.resolve();
  expect(useAuth.getState().user).toBeNull();expect(mock.unsubscribe).toHaveBeenCalled();
});
