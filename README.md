# Is This Job Right? 🔍

A Chrome extension that analyzes any job description and tells you whether it's worth applying — in seconds.

---

## What it does

When you're on a job listing page, click the floating **Analyze JD** button. The extension reads the job description, sends it to an AI model, and returns a scored breakdown across 5 criteria:

| Criterion | What it measures |
|---|---|
| 🔥 Pain Points | Stress and pressure signals in the role |
| 🎯 Seniority Match | How well the level matches a mid-level engineer |
| ⚡ Burnout Risk | Work-life balance red flags |
| 🛠 Skill Fit | How well responsibilities match common software engineering skills |
| 📈 Growth Potential | Learning opportunities and promotion hints |

Each is scored **1–10**. The headline number is the **overall median** — your at-a-glance fit score.

---

## Supported job sites

The button appears automatically on:
- LinkedIn Jobs
- Naukri
- Indeed
- Glassdoor
- Most company career pages (any URL with `/jobs/` or `/careers/`)

---

## Setup

### 1. Install the extension

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select the extension folder

### 2. Add your HuggingFace token

The extension uses HuggingFace's AI inference API. You need a free token to use it.

1. Go to [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)
2. Click **New token** → give it any name → select **Read** access → click **Create**
3. Copy the token (starts with `hf_...`)
4. Open the extension, paste it into the token field, and click **Save**

You only need to do this once. The token is stored locally on your device.

---

## How to use it

1. Open any job listing page
2. Look for the **🔍 Analyze JD** button in the bottom-right corner of the page
3. Click it — a results window opens automatically
4. Wait ~5–15 seconds for the AI to respond
5. Read your score breakdown

Your last **5 analyses** are saved and shown in the history section at the bottom.

---

## Troubleshooting

**The "Analyze JD" button doesn't appear**
The page may not have been detected as a job listing. Check that the URL or page content includes job-related keywords like "responsibilities" or "requirements." Try scrolling down so the full job description loads.

**"Extension context invalidated" error**
This happens when you reload the extension while a job tab is already open. Press **F5** to refresh the LinkedIn/job tab, then click Analyze JD again.

**"No JD text found" warning on the button**
The extension couldn't extract enough text from the page. Try scrolling down to fully load the job description, then click again.

**Analyzer window shows "Close this window and try again"**
Close the analyzer window, refresh the job listing tab, and click the button fresh.

**Analysis takes longer than 30 seconds**
The AI model may be cold-starting on HuggingFace's servers. It usually resolves within 15–20 seconds. The extension retries automatically up to 3 times.

---

## Privacy

- Your job description text is sent to **HuggingFace's API** for analysis — no other service
- Your HuggingFace token is stored locally in your browser using Chrome's built-in storage
- Your analysis history (last 5 results) is stored locally on your device only
- No data is collected, logged, or shared by this extension

---

## Tips

- Works best on pages where the full job description is visible — scroll down before clicking if LinkedIn shows a truncated preview
- The score is a signal, not a verdict. A 4/10 on burnout risk is worth reading the reason for
- If you disagree with the score, the model is small and fast — not perfect. Use it as a first filter, not the final word