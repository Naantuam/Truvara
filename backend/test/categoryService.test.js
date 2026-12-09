import { describe, it, expect } from "vitest";
import { matchCategory, buildCategoryList, normalizeCategoryName, categoryErrorMessage, PRESET_CATEGORIES } from "../src/services/categoryService.js";

const custom = [{ id: "c1", name: "Generator Repairs", type: "EXPENSE" }];

describe("matchCategory", () => {
  it("accepts a preset for its own type, returned as listed", () => {
    expect(matchCategory("rent", "EXPENSE")).toEqual({ name: "Rent" });
    expect(matchCategory("  Transport   &  fuel ", "EXPENSE")).toEqual({ name: "Transport & Fuel" });
    expect(matchCategory("Sales", "INCOME")).toEqual({ name: "Sales" });
  });

  it("accepts the company's own categories", () => {
    expect(matchCategory("generator repairs", "EXPENSE", custom)).toEqual({ name: "Generator Repairs" });
  });

  it("rejects a listed category used for the other type", () => {
    expect(matchCategory("Rent", "INCOME")).toEqual({ error: "wrong-type", listedType: "EXPENSE" });
  });

  it("rejects anything not on the list", () => {
    expect(matchCategory("Diesel", "EXPENSE")).toEqual({ error: "unknown" });
    expect(matchCategory("Generator Repairs", "EXPENSE")).toEqual({ error: "unknown" });
  });
});

describe("buildCategoryList", () => {
  it("lists presets first, then the company's own", () => {
    const list = buildCategoryList(custom);
    const presetCount = PRESET_CATEGORIES.INCOME.length + PRESET_CATEGORIES.EXPENSE.length;
    expect(list).toHaveLength(presetCount + 1);
    expect(list.slice(0, presetCount).every((c) => c.preset)).toBe(true);
    expect(list[presetCount]).toEqual({ id: "c1", name: "Generator Repairs", type: "EXPENSE", preset: false });
  });
});

describe("messages", () => {
  it("say what went wrong in plain words", () => {
    expect(normalizeCategoryName("  a   b ")).toBe("a b");
    expect(categoryErrorMessage("Rent", "INCOME", { error: "wrong-type", listedType: "EXPENSE" })).toBe('"Rent" is a category for debits, not credits.');
    expect(categoryErrorMessage("Diesel", "EXPENSE", { error: "unknown" })).toMatch(/isn't one of your categories/);
  });
});
