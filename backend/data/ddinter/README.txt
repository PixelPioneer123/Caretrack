Put the DDInter CSV files in THIS folder, then run (from the backend folder):

    npm run import-ddinter -- --dry-run     (preview, changes nothing)
    npm run import-ddinter                  (import)

Where to get the files
  DDInter - open-access drug-drug interaction database (Central South University, China).
  Open the DDInter website's "Download" page (ddinter.scbdd.com/download/ or the DDInter 2.0
  site, ddinter2.scbdd.com) and download the CSV files (one per drug category, files are
  usually named ddinter_downloads_code_A.csv, ..._B.csv, etc.).
  Expected columns: DDInterID_A, Drug_A, DDInterID_B, Drug_B, Level.

Licence (important for your report)
  The data is published under Creative Commons Attribution-NonCommercial-ShareAlike 4.0.
  Use it for non-commercial work, credit DDInter, and cite:
    Xiong G, et al. DDInter: an online drug-drug interaction database towards improving
    clinical decision-making and patient safety. Nucleic Acids Res. 2022;50(D1):D1200-D1207.
    Tian Y, et al. DDInter 2.0. Nucleic Acids Res. 2025;53(D1):D1356-D1362.

Do NOT commit the CSV files to a public repository unless you are sure that is allowed.
