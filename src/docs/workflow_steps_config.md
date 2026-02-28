# Hardcoded Workflow Configuration

All new workflows created via the admin panel will automatically be populated
with the following configuration. This ensures consistency and prevents
accidental deletion of critical logic.

## 1. Required Inputs

| Label          | Param Key       | Type    | Required |
| -------------- | --------------- | ------- | -------- |
| Upload Garment | `garment_image` | `image` | Yes      |

---

## 2. Execution Steps

### Step 1: Garment Analysis

- **Type**: `gpt_prompt_generation`
- **Model**: `gpt-5-mini-2025-08-07`
- **Output Key**: `garment_analysis`
- **System Prompt**:

> You are a product description expert for fashion.

- **User Prompt**:

```text
You will receive one image.
Treat it as the ACTUAL PRODUCT and the ONLY source of truth.

Output format:

description: 1 short sentence describing the garment.
details: 3–5 short product details that are small or easily missed visual details that an AI image generator might overlook.

Rules:
Describe only the garment.
Do NOT describe lighting, background, pose, or environment.
Do NOT guess brand, material composition, or manufacturing details.
Base all descriptions strictly on what is clearly visible.
If a small construction detail is visible (e.g., seams, closures, pockets, panels, cuffs, hems, stitching patterns, fastenings), explicitly include it in the details so it is not omitted in image generation.
Do NOT invent or assume hidden features.
If a detail is unclear or partially obscured, do not include it.
```

### Step 2: Reference Analysis

- **Type**: `gpt_prompt_generation`
- **Model**: `gpt-5-mini-2025-08-07`
- **Output Key**: `reference_analysis`
- **System Prompt**:

> You are a photography and composition expert.

- **User Prompt**:

```text
Describe provided image in one sentence using 5-10 words
```

### Step 3: Image Generation

- **Type**: `imagen_generate`
- **Config**:

```json
{
    "resolution": "2K",
    "aspect_ratio": "4:5",
    "prompt_template": "Reference image: {{reference_analysis}}/n/nGarment Image: {{garment_analysis}}/n/nTASK:Generate an ultra-realistic image that is a near-exact recreation of the reference image, with the only modification being the garment, which must match the garment image./n/nOUTPUT:Produce a single ultra-realistic image that looks like the same photo as the reference image, with the garment swapped in accurately from the garment image."
}
```
