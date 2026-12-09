import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { requirePermission } from "../middleware/requirePermission.js";
import {
  TransactionError,
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  approveTransaction,
  rejectTransaction,
  voidTransaction,
  getSummary,
} from "../services/transactionService.js";
import { CategoryError, listCategories, addCategory, removeCategory, MAX_CATEGORY_LENGTH } from "../services/categoryService.js";

const router = Router();
router.use(authenticate);

function handleTransactionError(err, res, next) {
  if (err instanceof TransactionError) return res.status(err.status).json({ detail: err.message });
  next(err);
}

const transactionCreateSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().positive(),
  narration: z.string().optional(),
  counterparty: z.string().optional(),
  category: z.string().optional(),
  occurredAt: z.string().datetime().transform((v) => new Date(v)),
  decisionId: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
});

const transactionUpdateSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  narration: z.string().optional(),
  counterparty: z.string().optional(),
  category: z.string().optional(),
  amount: z.number().positive().optional(),
  occurredAt: z.string().datetime().transform((v) => new Date(v)).optional(),
});

// ?from=YYYY-MM-DD&to=YYYY-MM-DD (both optional, both days included) limits
// the totals to a date range -- the Transactions page's date filter.
const dayParam = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  // Round-trip check: rejects impossible dates like 2026-02-31, which Date
  // would otherwise quietly roll over into March.
  .refine((v) => {
    const d = new Date(`${v}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Not a real date")
  .transform((v) => new Date(`${v}T00:00:00.000Z`))
  .optional();
const summaryQuerySchema = z
  .object({ from: dayParam, to: dayParam })
  .refine((q) => !q.from || !q.to || q.from <= q.to, "from must be on or before to");

// Categories: the preset list plus the company's own. Anyone who can see
// transactions can read the list; adding/removing is a company setting.
// Must come before "/:id" or "categories" would be parsed as an id.
const categorySchema = z.object({
  name: z.string().trim().min(1, "Give the category a name.").max(MAX_CATEGORY_LENGTH, `Keep category names to ${MAX_CATEGORY_LENGTH} characters.`),
  type: z.enum(["INCOME", "EXPENSE"]),
});

function handleCategoryError(err, res, next) {
  if (err instanceof CategoryError) return res.status(err.status).json({ detail: err.message });
  next(err);
}

router.get("/categories", requirePermission("finance:transaction:view"), async (req, res, next) => {
  try {
    res.json(await listCategories(req.user.tenantDb, req.user.companyId));
  } catch (err) {
    next(err);
  }
});

router.post("/categories", requirePermission("admin:settings:manage"), async (req, res, next) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ detail: parsed.error.issues[0]?.message || "Invalid category." });
  try {
    res.status(201).json(await addCategory(req.user.tenantDb, req.user, parsed.data));
  } catch (err) {
    handleCategoryError(err, res, next);
  }
});

router.delete("/categories/:id", requirePermission("admin:settings:manage"), async (req, res, next) => {
  try {
    await removeCategory(req.user.tenantDb, req.user, req.params.id);
    res.status(204).end();
  } catch (err) {
    handleCategoryError(err, res, next);
  }
});

// Must come before "/:id" or "summary" would be parsed as an id.
router.get("/summary", requirePermission("finance:transaction:view"), async (req, res, next) => {
  const parsed = summaryQuerySchema.safeParse({ from: req.query.from, to: req.query.to });
  if (!parsed.success) return res.status(400).json({ detail: parsed.error.issues[0].message });
  try {
    const summary = await getSummary(req.user.tenantDb, req.user.companyId, parsed.data);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

// `includeVoided=true`/`includeRejected=true` are silently ignored for
// anyone without finance:transaction:approve, rather than rejected --
// someone without access to this shouldn't even learn the flags exist.
router.get("/", requirePermission("finance:transaction:view"), async (req, res, next) => {
  try {
    const canSeeHidden = req.user.permissions.has("finance:transaction:approve");
    const transactions = await listTransactions(req.user.tenantDb, req.user.companyId, {
      decisionId: req.query.decisionId,
      taskId: req.query.taskId,
      type: req.query.type,
      includeVoided: canSeeHidden && req.query.includeVoided === "true",
      includeRejected: canSeeHidden && req.query.includeRejected === "true",
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", requirePermission("finance:transaction:view"), async (req, res, next) => {
  try {
    const canSeeHidden = req.user.permissions.has("finance:transaction:approve");
    const transaction = await getTransaction(req.user.tenantDb, req.user.companyId, req.params.id, {
      includeVoided: canSeeHidden,
      includeRejected: canSeeHidden,
    });
    res.json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

router.post("/", requirePermission("finance:transaction:create"), async (req, res, next) => {
  const parsed = transactionCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ detail: "Invalid transaction payload." });

  try {
    const transaction = await createTransaction(req.user.tenantDb, req.user, parsed.data);
    res.status(201).json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

router.patch("/:id", requirePermission("finance:transaction:edit"), async (req, res, next) => {
  const parsed = transactionUpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ detail: "Invalid transaction payload." });

  try {
    const transaction = await updateTransaction(req.user.tenantDb, req.user, req.params.id, parsed.data);
    res.json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

router.post("/:id/approve", requirePermission("finance:transaction:approve"), async (req, res, next) => {
  try {
    const transaction = await approveTransaction(req.user.tenantDb, req.user, req.params.id);
    res.json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

const reasonSchema = z.object({ reason: z.string().min(1, "A reason is required.") });

router.post("/:id/reject", requirePermission("finance:transaction:approve"), async (req, res, next) => {
  const parsed = reasonSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ detail: parsed.error.issues[0]?.message || "Invalid payload." });

  try {
    const transaction = await rejectTransaction(req.user.tenantDb, req.user, req.params.id, parsed.data.reason);
    res.json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

router.post("/:id/void", requirePermission("finance:transaction:approve"), async (req, res, next) => {
  const parsed = reasonSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ detail: parsed.error.issues[0]?.message || "Invalid payload." });

  try {
    const transaction = await voidTransaction(req.user.tenantDb, req.user, req.params.id, parsed.data.reason);
    res.json(transaction);
  } catch (err) {
    handleTransactionError(err, res, next);
  }
});

export default router;
