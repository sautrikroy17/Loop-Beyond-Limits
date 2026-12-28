import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, sanitiseId, sanitiseQuery, requireString } from "../src/server/middleware/security";
afterEach(()=>vi.useRealTimers());
describe("rate limiter",()=>{
  it("allows exactly 60 calls and rejects the 61st",()=>{
    for(let i=0;i<60;i++) expect(()=>checkRateLimit("client-a")).not.toThrow();
    expect(()=>checkRateLimit("client-a")).toThrow("Rate limit exceeded");
  });
  it("isolates callers",()=>expect(()=>checkRateLimit("client-b")).not.toThrow());
  it("resets on the exact boundary",()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date("2026-01-01"));
    checkRateLimit("boundary",1);
    vi.advanceTimersByTime(59999);expect(()=>checkRateLimit("boundary",1)).toThrow();
    vi.advanceTimersByTime(1);expect(()=>checkRateLimit("boundary",1)).not.toThrow();
  });
  it("honors a custom limit",()=>{checkRateLimit("custom",1);expect(()=>checkRateLimit("custom",1)).toThrow();});
});
describe("input validation",()=>{
  it("removes HTML and script",()=>expect(sanitiseQuery("<script>bad</script><b>hello</b>")).toBe("hello"));
  it("trims control characters",()=>expect(sanitiseQuery("  a\u0000b  ")).toBe("ab"));
  it("limits length",()=>expect(sanitiseQuery("ab".repeat(200))).toHaveLength(200));
  it("handles null",()=>expect(sanitiseQuery(null)).toBe(""));
  it("accepts a valid id",()=>expect(sanitiseId("Ab-1_x")).toBe("Ab-1_x"));
  it.each(["../file","id?x=1","<script>","foo/bar","a".repeat(64)+"../"])("rejects %s",id=>expect(()=>sanitiseId(id)).toThrow());
  it("requires non-empty string",()=>expect(()=>requireString("  ","name")).toThrow());
  it("rejects non-string input",()=>expect(()=>requireString(123,"name")).toThrow());
  it("trims and limits valid input",()=>expect(requireString(" abc ","name",2)).toBe("ab"));
});
