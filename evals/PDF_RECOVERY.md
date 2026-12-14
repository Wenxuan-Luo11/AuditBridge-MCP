# Original PDF recovery

The original six-page JEA NDA from ContractNLI has readable rendered pages and corrupt character mappings in portions of its text layer. Native extraction located 11/19 original human evidence spans.

Automatic detection now routes suspect pages to local Poppler rendering at 300 DPI and Tesseract English OCR. OCR returns words, confidence and coordinates. The original source PDF is preserved.

The same fixed original document now yields 18/19 exact normalized page matches. The remaining span matches its substantive body on page four, but OCR misread the list marker. That candidate is explicitly marked for reviewer inspection. Including that candidate, 19/19 spans have page locations. This is a result on one original document, not a population-wide OCR accuracy claim.

The mixed-case detection heuristic can flag legitimate technical terms and miss other corruptions. Low-confidence OCR and failed recovery remain visible review requirements. Expand the regression corpus before broad ingestion promises.

The image-only smoke test in verify-ocr-smoke.ts is a deterministic integration regression. Real extraction quality is measured with the original JEA PDF, its hash, and ContractNLI's original human evidence spans.
