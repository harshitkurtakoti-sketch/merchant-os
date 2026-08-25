@echo off
git init
git config user.email "taarun2001@gmail.com"
git config user.name "Taarun K"
git add .
git commit -m "MerchantOS: Complete bahi-khata financial OS with deterministic engines, mobile layout fixes & Supabase persistence"
git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/taarun2001/merchant-os.git
git push -u origin main
