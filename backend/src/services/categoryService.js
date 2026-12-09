import { recordAuditEvent } from "../utils/audit.js";

// Transaction categories: a fixed preset list every company starts with,
// plus categories a company adds itself (Settings, admin:settings:manage).
// A transaction's category stays a plain text column -- older transactions
// recorded before this list existed keep whatever they were given; only new
// entries (or a changed category) must come from the list.

export class CategoryError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CategoryError";
    this.status = status;
  }
}

export const PRESET_CATEGORIES = {
  INCOME: ["Sales", "Services", "Loans & Capital", "Refunds", "Other Income"],
  EXPENSE: [
    "Salaries",
    "Rent",
    "Utilities",
    "Transport & Fuel",
    "Supplies",
    "Equipment",
    "Bank Charges",
    "Taxes",
    "Marketing",
    "Other Expense",
  ],
};

export const MAX_CATEGORY_LENGTH = 40;
const TRANSACTION_OPTIONS = { timeout: 15000 };

// Trim and collapse inner whitespace, so "  Office   supplies " and
// "Office supplies" are the same category.
export const normalizeCategoryName = (name) => String(name ?? "").trim().replace(/\s+/g, " ");
const sameName = (a, b) => normalizeCategoryName(a).toLowerCase() === normalizeCategoryName(b).toLowerCase();

// Every category on the list, presets first: [{ name, type, preset, id? }].
export function buildCategoryList(custom = []) {
  const presets = Object.entries(PRESET_CATEGORIES).flatMap(([type, names]) => names.map((name) => ({ name, type, preset: true })));
  const own = custom.map((c) => ({ id: c.id, name: c.name, type: c.type, preset: false }));
  return [...presets, ...own];
}

// Looks a category name up on the list for a transaction of `type`.
//   { name }               -- on the list for that type (name as listed)
//   { error: "wrong-type" } -- on the list, but for the other type
//   { error: "unknown" }    -- not on the list at all
export function matchCategory(name, type, custom = []) {
  const found = buildCategoryList(custom).find((c) => sameName(c.name, name));
  if (!found) return { error: "unknown" };
  if (found.type !== type) return { error: "wrong-type", listedType: found.type };
  return { name: found.name };
}

const typeWord = (type) => (type === "INCOME" ? "credits" : "debits");

export function categoryErrorMessage(name, type, result) {
  if (result.error === "wrong-type") {
    return `"${normalizeCategoryName(name)}" is a category for ${typeWord(result.listedType)}, not ${typeWord(type)}.`;
  }
  return `"${normalizeCategoryName(name)}" isn't one of your categories. Pick one from the list, or ask an admin to add it in Settings.`;
}

export async function listCategories(db, companyId) {
  const custom = await db.transactionCategory.findMany({ where: { companyId }, orderBy: { name: "asc" } });
  return buildCategoryList(custom);
}

// Used inside a transaction create/update (same Prisma transaction `tx`).
export async function loadCustomCategories(tx, companyId) {
  return tx.transactionCategory.findMany({ where: { companyId } });
}

export async function addCategory(db, actor, { name, type }) {
  const clean = normalizeCategoryName(name);
  if (!clean) throw new CategoryError("Give the category a name.");
  if (clean.length > MAX_CATEGORY_LENGTH) throw new CategoryError(`Keep category names to ${MAX_CATEGORY_LENGTH} characters.`);

  return db.$transaction(async (tx) => {
    const custom = await loadCustomCategories(tx, actor.companyId);
    if (buildCategoryList(custom).some((c) => sameName(c.name, clean))) {
      throw new CategoryError(`"${clean}" is already a category.`, 409);
    }
    const created = await tx.transactionCategory.create({
      data: { companyId: actor.companyId, name: clean, type, createdById: actor.userId },
    });
    await recordAuditEvent(tx, {
      companyId: actor.companyId,
      actorId: actor.userId,
      action: "category.added",
      entityType: "TransactionCategory",
      entityId: created.id,
      changes: { name: created.name, type: created.type },
    });
    return { id: created.id, name: created.name, type: created.type, preset: false };
  }, TRANSACTION_OPTIONS);
}

// Removing a category doesn't touch transactions already filed under it --
// they keep the name; it just can't be picked for new ones.
export async function removeCategory(db, actor, id) {
  return db.$transaction(async (tx) => {
    const existing = await tx.transactionCategory.findFirst({ where: { id, companyId: actor.companyId } });
    if (!existing) throw new CategoryError("Category not found.", 404);
    await tx.transactionCategory.delete({ where: { id } });
    await recordAuditEvent(tx, {
      companyId: actor.companyId,
      actorId: actor.userId,
      action: "category.removed",
      entityType: "TransactionCategory",
      entityId: id,
      changes: { name: existing.name, type: existing.type },
    });
  }, TRANSACTION_OPTIONS);
}
