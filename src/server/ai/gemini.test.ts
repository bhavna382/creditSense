import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { askGemini } from "./gemini";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GEMINI_API_KEY", "test");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const says = (text: string) => Response.json({ candidates: [{ content: { parts: [{ text: "thinking", thought: true }, { text: JSON.stringify({ text }) }] } }] });
const refuses = (status: number) => Response.json({ error: { message: "No" } }, { status });
const ask = () =>
  askGemini({ instructions: "", messages: [{ role: "user", text: "Hi" }], format: {}, shape: z.object({ text: z.string() }), findProblem: ({ text }) => (text === "bad" ? "Bad" : undefined) });
const models = () => fetchMock.mock.calls.map(([url]) => String(url).match(/models\/(.+):/)![1]);

test("an answer that fails our checks is asked for again from the same model", async () => {
  fetchMock.mockResolvedValueOnce(says("bad")).mockResolvedValueOnce(says("good"));
  expect(await ask()).toEqual({ text: "good" });
  expect(new Set(models()).size).toBe(1);
});

test("the backup model is used when the first is down", async () => {
  fetchMock.mockResolvedValueOnce(refuses(503)).mockResolvedValueOnce(says("good"));
  expect(await ask()).toEqual({ text: "good" });
  expect(new Set(models()).size).toBe(2);
});

test("after two failures the user gets an error, never a made-up answer", async () => {
  fetchMock.mockImplementation(async () => says("bad"));
  await expect(ask()).rejects.toMatchObject({ status: 503 });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  fetchMock.mockImplementation(async () => refuses(429));
  await expect(ask()).rejects.toMatchObject({ status: 429, message: expect.stringContaining("limit") });
});

test("a missing key is an error, and nothing is sent", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  await expect(ask()).rejects.toMatchObject({ status: 503 });
  expect(fetchMock).not.toHaveBeenCalled();
});
