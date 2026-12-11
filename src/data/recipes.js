// Canonical M1.1 Crafting Recipes. Pure JS, zero DOM/Preact imports.

export const CRAFT_RECIPES = [
    {
        id: 'Plywood',
        inputRes: 'Lumber',
        baseCost: 100,
        disabledIfTrait: 'kindling_kindred',
    },
    {
        id: 'Brick',
        inputRes: 'Cement',
        baseCost: 40,
        flierInputRes: 'Stone',
        flierBaseCost: 60,
    },
    {
        id: 'Wrought_Iron',
        inputRes: 'Iron',
        baseCost: 80,
    },
];

export const CRAFT_RECIPE_MAP = Object.fromEntries(CRAFT_RECIPES.map((r) => [r.id, r]));
