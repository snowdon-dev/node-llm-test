# Plan: Add RotN Rule to Associativity Factory

## Overview
Implement a working RotN text mutation rule that uses a random shift generated once during construction, and integrate it with the AssociativityLevelFactory. Fix all type errors and ensure tests pass.

## Current State
- `RotN` class in `src/domain/characterRules/rules/rotn.ts` is a stub (returns input unchanged)
- `MessageTransformer` generates a random shift via `presentationNoiseRandom.rand(25)` and applies rotN separately
- Type errors existed in `api.ts`, test files, and integration points
- The shift should be consistent throughout the lifecycle (generated once)

## Steps

### 1. Fix RotN Rule Implementation ✅
- Updated `src/domain/characterRules/rules/rotn.ts`:
  - Accept `IRandom` in constructor
  - Generate shift once in constructor using `random.rand(25)`
  - Call `rotN()` from `characters.ts` with the stored shift in `apply()`

### 2. Fix AssociativityLevelFactory ✅
- Updated `src/domain/characterRules/associativity-factory.ts`:
  - Pass `random` parameter to `RotN` constructor when creating start rules
  - Modified constructor to accept and store `random` for creating RotN rules
  - Updated to pass random when creating RotN rules

### 3. Fix API and Config Issues ✅
- Fixed `src/infra/api.ts`:
  - Import `defaultIntensity` from config
  - Import `AssociativityLevelFactory` and `IAssociativityLevelFactory` from index
  - Import `RandomSource` for creating random instances
  - Import `enumFlagsToBooleans` and `Feature` from levels
  - Fixed `makeDefaultAssociativityLevelFactory()` to properly create factory with random
  - Fixed `build()` to properly create and pass factory
  - Fixed `Puzzle` constructor calls to use `PuzzleInput` interface

### 4. Fix create.ts ✅
- Updated `src/infra/create.ts`:
  - Made `associativityLevelFactory` parameter optional in `createApp` and `createAppWithRandom`
  - Added `createDefaultFactory()` function to create default factory when not provided
  - Fixed imports to include `AssociativityLevelFactory`

### 5. Fix Test Files ✅
- Updated `src/__tests__/CharacterRules.test.ts`:
  - Fixed `AssociativityLevelFactory` constructor call (now needs options, startRuleTypes, random)
  - Added import for `RotN`
- Fixed `src/__tests__/PuzzlePlan.test.ts`:
  - Added missing `next` property to mock IRandom
- Fixed `src/__tests__/interface.test.ts`:
  - Tests now pass with updated `createApp` signature

### 6. Add Tests for RotN ✅
- Added test suite for `RotN` rule in `CharacterRules.test.ts`:
  - Test that shift is generated once and reused
  - Test that rotN transformation works correctly with various shifts
  - Test that non-alphabetic characters are preserved
  - Test handling of uppercase, lowercase, and mixed case
  - Test wrap-around behavior
  - Test empty string handling

### 7. Run Checks ✅
- `npm run check` passes with no errors
- `npm run pretty:check` passes with no errors
- `npm test` passes with all tests passing (188 tests passed, 2 skipped)

### 8. Clean Up ✅
- All imports use correct paths (.js extensions for ESM)
- Prettier formatting verified
- No debug/console logs

## Files Modified
1. `src/domain/characterRules/rules/rotn.ts` ✅
2. `src/domain/characterRules/associativity-factory.ts` ✅
3. `src/infra/api.ts` ✅
4. `src/infra/create.ts` ✅
5. `src/__tests__/CharacterRules.test.ts` ✅
6. `src/__tests__/PuzzlePlan.test.ts` ✅
7. `src/__tests__/interface.test.ts` ✅ (no changes needed - worked with updated createApp)

## Verification
- ✅ `npm run check` passes with no errors
- ✅ `npm run pretty:check` passes with no errors  
- ✅ `npm test` passes with all tests passing (188 passed, 2 skipped)

## Summary
Successfully implemented the RotN rule with:
- Shift generated once in constructor using `random.rand(25)`
- Proper integration with `AssociativityLevelFactory`
- Fixed all type errors in the codebase
- Added comprehensive tests for the RotN rule
- All checks and tests pass
