/** Every call waits a little. Add ?fail to the address to make calls fail, ?empty for a new workspace. */
export const flags = { fail: new URLSearchParams(location.search).has("fail"), empty: new URLSearchParams(location.search).has("empty") };

export function reply<T>(data: T, ms = 500): Promise<T> {
  return new Promise((ok, no) => setTimeout(() => (flags.fail ? no(new Error("Network error")) : ok(data)), ms));
}
