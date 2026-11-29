import { describe, expect, it } from "vitest";
import { alegeApiBase, basenameDinBase } from "@/lib/retea";

const baza = { search: "", hostname: "demo.ro", origin: "https://demo.ro", baseUrl: "/", salvat: "https://salvat.ro/" };
describe("alegeApiBase", () => {
  it("(a) ?api= are prioritate", () => expect(alegeApiBase({ ...baza, search: "?api=https://x.ro/", baseUrl: "/app/", hostname: "localhost" })).toBe("https://x.ro"));
  it("(b) bază diferită de / folosește origin și ignoră salvat", () => expect(alegeApiBase({ ...baza, baseUrl: "/app/" })).toBe("https://demo.ro"));
  it("(c) localhost folosește portul 8000 și ignoră salvat", () => {
    expect(alegeApiBase({ ...baza, hostname: "localhost" })).toBe("http://localhost:8000");
    expect(alegeApiBase({ ...baza, hostname: "127.0.0.1" })).toBe("http://localhost:8000");
  });
  it("(d) altfel valoarea salvată", () => expect(alegeApiBase(baza)).toBe("https://salvat.ro"));
  it("Setări în sesiune suprascrie b/c", () => expect(alegeApiBase({ ...baza, hostname: "localhost", sesiune: "https://manual.ro" })).toBe("https://manual.ro"));
  it("basename", () => { expect(basenameDinBase("/")).toBe("/"); expect(basenameDinBase("/app/")).toBe("/app"); });
});
