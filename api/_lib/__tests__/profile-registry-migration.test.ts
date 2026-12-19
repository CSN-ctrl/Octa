import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("profile registry migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612230000_profile_race_avatar_registry.sql"),
    "utf8",
  );

  it("seeds races, eleven avatars, and drops race enum", () => {
    expect(sql).toContain("profile_races");
    expect(sql).toContain("profile_avatars");
    expect(sql).toContain("avatar_preset_11");
    expect(sql).toContain("'Later phase'");
    expect(sql).toContain("user_game_profiles_race_enum");
  });
});