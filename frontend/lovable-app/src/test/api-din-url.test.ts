import { beforeEach, describe, expect, it } from "vitest";

import { API_KEY, aplicaApiDinUrl, getApiBase } from "@/lib/retea";

// jsdom keeps localStorage and history between tests in a file, so every case
// starts from a clean URL and an empty API_BASE.
const puneUrl = (search: string) => window.history.replaceState({}, "", `/${search}`);

describe("?api=<url> din bara de adrese", () => {
  beforeEach(() => {
    localStorage.clear();
    puneUrl("");
  });

  it("salvează valoarea ca API_BASE și scoate slash-ul final", () => {
    puneUrl("?api=https://api.example.test/");

    expect(aplicaApiDinUrl()).toBe("https://api.example.test");
    expect(localStorage.getItem(API_KEY)).toBe("https://api.example.test");
    expect(getApiBase()).toBe("http://localhost:8000") // jsdom = localhost, regula (c);
  });

  it("scoate parametrul din adresă fără reîncărcare", () => {
    puneUrl("?api=https://api.example.test");

    aplicaApiDinUrl();

    expect(window.location.search).toBe("");
    expect(window.location.pathname).toBe("/");
  });

  it("păstrează ceilalți parametri ai paginii", () => {
    puneUrl("?data=2026-05-01&api=https://api.example.test");

    aplicaApiDinUrl();

    expect(window.location.search).toBe("?data=2026-05-01");
  });

  it("acceptă și http://", () => {
    puneUrl("?api=http://localhost:8000");

    expect(aplicaApiDinUrl()).toBe("http://localhost:8000");
    expect(localStorage.getItem(API_KEY)).toBe("http://localhost:8000");
  });

  it("ignoră valorile care nu încep cu http:// sau https://", () => {
    puneUrl("?api=api.example.test");

    expect(aplicaApiDinUrl()).toBeNull();
    expect(localStorage.getItem(API_KEY)).toBeNull();
    expect(getApiBase()).toBe("http://localhost:8000");
    expect(window.location.search).toBe("");
  });

  it("ignoră un parametrul gol fără să șteargă API_BASE salvat", () => {
    localStorage.setItem(API_KEY, "https://de-pastrat.ro");
    puneUrl("?api=");

    expect(aplicaApiDinUrl()).toBeNull();
    expect(localStorage.getItem(API_KEY)).toBe("https://de-pastrat.ro");
  });

  it("nu face nimic când parametrul lipsește", () => {
    puneUrl("");

    expect(aplicaApiDinUrl()).toBeNull();
    expect(localStorage.getItem(API_KEY)).toBeNull();
  });
});
