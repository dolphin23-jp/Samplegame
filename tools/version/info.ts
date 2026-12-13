/** ビルドの バージョンの かたち（node を つかわない ぶん。テストからも 読む） */
export interface BuildInfo { id: string; label: string; sha: string }

/** 日本時間で「年月日時分秒-コミット」（文字の 大小で 新旧を くらべられる）と「12/13 15:04」 */
export function formatBuild(now: Date, sha: string): BuildInfo {
  const t = new Date(now.getTime() + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  const ymd = `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}`;
  const hms = `${p(t.getUTCHours())}${p(t.getUTCMinutes())}${p(t.getUTCSeconds())}`;
  return {
    id: `${ymd}${hms}-${sha}`,
    label: `${t.getUTCMonth() + 1}/${t.getUTCDate()} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`,
    sha,
  };
}
