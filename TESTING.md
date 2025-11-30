# How to Test VaaS Prototype

## Prerequisites
- **Backend** is running on port `8000` (started via `uvicorn`).
- **Frontend** is running on port `3000` (started via `npm run dev`).

## Testing Steps

1.  **Open the Dashboard**
    - Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

2.  **Enter Property Details**
    - The form on the left is pre-filled with sample data (Address, Sqft, Beds, etc.).
    - Feel free to modify them (e.g., change **Sqft** to `2500`).

3.  **Run Valuation**
    - Click the blue **"Run Valuation"** button.
    - *Note: The first request might take a second to wake up the model.*

4.  **View "Glass Box" Logic**
    - **Center Panel:** You will see the top 5 comparable properties found by the backend.
    - **Adjustments:** Look at the "Adjustments" tags to see how the price was derived (e.g., "Sqft diff: -100. Adj: -$15,000").

5.  **Interactive Adjustment**
    - This is the "Workbench" feature.
    - **Drag the slider** for any comp to change its weight (Influence).
    - Watch the **Estimated Value** in the Right Panel update instantly!

## Troubleshooting
- **No Comps?** Ensure the backend is running.
- **Backend Error?** Check the terminal where `uvicorn` is running for logs.
