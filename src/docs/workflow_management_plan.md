# Final Workflow Management System (v4)

## Overview

A streamlined system for administrators to manage AI workflows. Workflows are
purchased for a single flat fee, while the internal cost of running them depends
on the specific AI Models enabled for that workflow.

## Objectives

- **Hardcoded Logic**: Automate complex steps and prompts internally (no
  database dependencies).
- **Single Workflow Price**: One `price` field per workflow for user purchase.
- **Model-Based Costs**: `Generation Cost` is defined per AI Model.
- **Media Reuse**: Simple library for "Before" images.
- **Safety**: No deletion; use `is_active` toggle.

## Functional Requirements

### 1. Workflow Editor

- **Visuals**:
  - **Before Image**: Choose from Gallery (previous URLs) or Upload.
  - **After Image**: Upload new.
- **Identification**: Name, Description, Category/Subcategory.
- **Financials**:
  - **Workflow Price**: The cost for a user to purchase the workflow.
- **AI Model Selection**:
  - List available AI Models from the `ai_models` table.
  - Display the `Generation Cost` for each model.
  - Enable/Disable specific models for the workflow.
- **Settings**: `Active`, `Coming Soon`, `Public`.
- **Logic**: Hardcoded injection of 1 Input (Garment) and 3 Steps (Analysis x2,
  Generation).

---

# Implementation Plan

## Phase 1: Database Migration

- [ ] Add `generation_cost` to `ai_models`.
- [ ] Seed default costs for models (Basic: 5, Pro: 10, etc.).

## Phase 2: Core Hooks & Logic

- [ ] Update `useWorkflows` hook.
- [ ] Create `useAIModels` hook.
- [ ] Define `HARDCODED_CONFIG` in `src/constants/workflowConfig.ts`.

## Phase 3: Workflow UI

- [ ] Refactor `WorkflowsPage.tsx` (Table view, no delete).
- [ ] Build `WorkflowForm.tsx` (Gallery selector, Tier checkboxes).

## Hardcoded Workflow Configuration

- **Input**: "Upload Garment" (`garment_image`)
- **Step 1**: GPT-5 Mini (Garment analysis)
- **Step 2**: GPT-5 Mini (Reference analysis)
- **Step 3**: Imagen-3 (Final generation)
