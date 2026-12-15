import { z } from "zod";

export const CreateWarehouseInventorySchema = z.object({
  quantity: z
    .number("quantity must be a number")
    .min(0, "quantity must be >= 0"),

  reorderQuantity: z
    .number("reorderQuantity must be a number")
    .min(0, "reorderQuantity must be >= 0"),

  warehouseId: z
    .string("warehouseId must be a string")
    .min(1, "warehouseId cannot be empty"),
});

export const inventorySchema = z
  .object({
    sku: z.string("sku must be a string").optional(),

    name: z.string("name is required").trim().min(1, "name cannot be empty"),

    boughtPrice: z
      .number("boughtPrice is required")
      .min(0, "boughtPrice must be >= 0"),

    sellingPrice: z
      .number("sellingPrice is required")
      .min(0, "sellingPrice must be >= 0"),

    brand: z.string("brand must be a string").trim().optional(),

    unit: z.string("unit is required").trim().min(1, "unit cannot be empty"),

    initialQuantity: z
      .number("initialQuantity is required")
      .min(0, "initialQuantity must be >= 0"),

    inventoryCategoryId: z.string("inventoryCategoryId is required").optional(),

    warehouseInventories: z
      .array(CreateWarehouseInventorySchema)
      .min(1, "warehouseInventories must contain at least one item"),

    hasTransactions: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.hasTransactions) return true;

      // Calculate the sum of all warehouse quantities
      const totalWarehouseQuantity = data.warehouseInventories.reduce(
        (sum, warehouse) => sum + (warehouse.quantity || 0),
        0,
      );
      // Ensure it equals the initial quantity
      return totalWarehouseQuantity === data.initialQuantity;
    },
    {
      message:
        "The sum of warehouse quantities must equal the initial quantity",
      path: ["initialQuantity"], // This will show the error on the warehouse inventories field
    },
  );

export const inventoryUpdateSchema = z
  .object({
    sku: z.string("sku must be a string").optional(),

    name: z.string("name is required").trim().min(1, "name cannot be empty"),

    boughtPrice: z
      .number("boughtPrice is required")
      .min(0, "boughtPrice must be >= 0"),

    sellingPrice: z
      .number("sellingPrice is required")
      .min(0, "sellingPrice must be >= 0"),

    brand: z.string("brand must be a string").trim().optional(),

    unit: z.string("unit is required").trim().min(1, "unit cannot be empty"),

    initialQuantity: z
      .number("initialQuantity is required")
      .min(0, "initialQuantity must be >= 0"),

    inventoryCategoryId: z.string("inventoryCategoryId is required").optional(),

    warehouseInventories: z
      .array(CreateWarehouseInventorySchema)
      .min(1, "warehouseInventories must contain at least one item"),

    hasTransactions: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.hasTransactions) return true;

      // Calculate the sum of all warehouse quantities
      const totalWarehouseQuantity = data.warehouseInventories.reduce(
        (sum, warehouse) => sum + (warehouse.quantity || 0),
        0,
      );
      // Ensure it equals the initial quantity
      return totalWarehouseQuantity === data.initialQuantity;
    },
    {
      message:
        "The sum of warehouse quantities must equal the initial quantity",
      path: ["initialQuantity"], // This will show the error on the warehouse inventories field
    },
  );

// Schema for array of inventory items (bulk creation)
export const inventoriesArraySchema = z.object({
  inventories: z
    .array(inventorySchema)
    .min(1, "At least one product is required"),
});

const setupInventorySchema = z
  .object({
    sku: z.string("sku must be a string").optional(),
    name: z.string("name is required").trim().min(1, "name cannot be empty"),
    boughtPrice: z
      .number("boughtPrice is required")
      .min(0, "boughtPrice must be >= 0"),
    sellingPrice: z
      .number("sellingPrice is required")
      .min(0, "sellingPrice must be >= 0"),
    brand: z.string("brand must be a string").trim().optional(),
    unit: z.string("unit is required").trim().min(1, "unit cannot be empty"),
    inventoryCategoryId: z.string().optional(),
    warehouseInventories: z
      .array(CreateWarehouseInventorySchema)
      .min(1, "warehouseInventories must contain at least one item"),
  })
  .superRefine((data, context) => {
    const seenWarehouseIds = new Set<string>();

    data.warehouseInventories.forEach((warehouse, index) => {
      if (seenWarehouseIds.has(warehouse.warehouseId)) {
        context.addIssue({
          code: "custom",
          message: "A warehouse can only be selected once per inventory",
          path: ["warehouseInventories", index, "warehouseId"],
        });
      }
      seenWarehouseIds.add(warehouse.warehouseId);
    });
  });

export const setupInventoriesArraySchema = z.object({
  inventories: z
    .array(setupInventorySchema)
    .min(1, "At least one product is required"),
});

export const QuickInventorySchema = z.object({
  sku: z.string("sku must be a string").optional(),

  name: z.string("name is required").trim().min(1, "name cannot be empty"),

  boughtPrice: z
    .number("boughtPrice is required")
    .min(0, "boughtPrice must be >= 0"),

  sellingPrice: z
    .number("sellingPrice is required")
    .min(0, "sellingPrice must be >= 0"),

  brand: z.string("brand must be a string").trim().optional(),

  unit: z.string("unit is required").trim().min(1, "unit cannot be empty"),

  inventoryCategoryId: z.string("inventoryCategoryId is required").optional(),
});

export type inventoriesArrayFormValues = z.infer<typeof inventoriesArraySchema>;
export type setupInventoriesArrayFormValues = z.infer<
  typeof setupInventoriesArraySchema
>;
export type inventoryFormValues = z.infer<typeof inventorySchema>;
export type inventoryUpdateFormValues = z.infer<typeof inventoryUpdateSchema>;
export type QuickInventoryFormValues = z.infer<typeof QuickInventorySchema>;
export type warehouseInventoryFormValues = z.infer<
  typeof CreateWarehouseInventorySchema
>;

export const InventoryCategorySchema = z.object({
  name: z.string("name is required").min(1, "name cannot be empty"),
  description: z.string("description must be a string").optional(),
});

export type InventoryCategoryFormValues = z.infer<
  typeof InventoryCategorySchema
>;
