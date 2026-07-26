import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiDownload,
  getAccessToken,
  setAccessToken,
  setRefreshToken,
} from "./api";

function mockResponse({
  status,
  json,
  text = "",
  blob = new Blob(["response"]),
}: {
  status: number;
  json?: unknown;
  text?: string;
  blob?: Blob;
}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: vi.fn().mockResolvedValue(json),
    text: vi.fn().mockResolvedValue(text),
    blob: vi.fn().mockResolvedValue(blob),
  };
}

describe("apiDownload", () => {
  const fetchMock = vi.fn();
  const createObjectURL = vi.fn(() => "blob:csv-download");
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("URL", {
      createObjectURL,
      revokeObjectURL,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  it("refreshes an expired access token and retries the download once", async () => {
    const csvBlob = new Blob(["id,value"]);
    setAccessToken("expired-access");
    setRefreshToken("valid-refresh");
    fetchMock
      .mockResolvedValueOnce(mockResponse({ status: 401 }))
      .mockResolvedValueOnce(
        mockResponse({
          status: 200,
          json: {
            accessToken: "fresh-access",
            refreshToken: "rotated-refresh",
          },
        })
      )
      .mockResolvedValueOnce(mockResponse({ status: 200, blob: csvBlob }));

    await apiDownload(
      "/v1/forms/form-1/responses/export",
      "responses.csv"
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "http://localhost:3000/v1/forms/form-1/responses/export",
      {
        headers: {
          Authorization: "Bearer expired-access",
        },
      }
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "http://localhost:3000/v1/auth/refresh",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: "valid-refresh" }),
      }
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "http://localhost:3000/v1/forms/form-1/responses/export",
      {
        headers: {
          Authorization: "Bearer fresh-access",
        },
      }
    );
    expect(getAccessToken()).toBe("fresh-access");
    expect(createObjectURL).toHaveBeenCalledWith(csvBlob);
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:csv-download");
    expect(document.querySelector("a[download='responses.csv']")).toBeNull();
  });

  it("does not refresh again when the retried download is unauthorized", async () => {
    setAccessToken("expired-access");
    setRefreshToken("valid-refresh");
    fetchMock
      .mockResolvedValueOnce(mockResponse({ status: 401 }))
      .mockResolvedValueOnce(
        mockResponse({
          status: 200,
          json: { accessToken: "fresh-access" },
        })
      )
      .mockResolvedValueOnce(
        mockResponse({
          status: 401,
          text: JSON.stringify({ message: "Session expired" }),
        })
      );

    await expect(
      apiDownload("/v1/forms/form-1/responses/export", "responses.csv")
    ).rejects.toThrow("Session expired");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      fetchMock.mock.calls.filter(([url]) => url.endsWith("/v1/auth/refresh"))
    ).toHaveLength(1);
  });
});
