# Viyora — 150 Demo Users Full Test Report (100 visa + 50 tools)

Run: 2026-12-31T10:55:11.405Z · Duration: 13s · Script: `bun scripts/demo-100-users.ts`

Owner order (30 Dec 2026): 100 demo visa users, sab ka criteria different (home country, destination,
category, taleem, marks/GPA, IELTS/test, budget/funding, umar, trade/experience, family situation),
plus a separate 50 users for all tools, with real-like TEST-marked sample documents and files made from them.
Sample documents are clearly TEST-marked, never forged or submission-ready. No real saved data was touched:
each demo user ran in fresh in-memory storage (their own phone) and files were built in memory only.

## Result: PASS · 0 warnings

## Group A — 100 visa apply users by door

| Door | Users | Guide results shown (total) |
|---|---:|---:|
| study | 32 | 36 |
| work | 24 | 42 |
| visit | 12 | 12 |
| hajj | 8 | 8 |
| business | 6 | 6 |
| family | 6 | 6 |
| medical | 6 | 6 |
| transit | 6 | 6 |

| # | Demo user | Home → Destination | Door | Criteria (different har user ka) | Results | Top result | Eligibility | File pages | ZIP files | Account |
|---:|---|---|---|---|---:|---|---|---:|---:|---|
| A1 | Ahmed Ahmed | Pakistan → Germany | study | age 33; funding=fully-funded, field=medical, level=bachelor, qual=fsc, marks=m90, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=usat, hatUsatScore=s60 | 1 | Germany — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A2 | Fatima Shrestha | Pakistan → Hungary | study | age 29; funding=all, field=science, level=master, qual=bs, marks=m80, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=hat, hatUsatScore=s50 | 2 | Erasmus Mundus Joint Masters (EU scholarships) — per-programme deadlin | study catalogue yes=0 check=5 hidden=80 | 5 | 5 | created+saved+relogin ok |
| A3 | Ali Ochieng | Pakistan → China | study | age 36; funding=partial, field=design, level=phd, qual=ms, marks=m70, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=hat, hatUsatScore=s50 | 1 | China — Study | study catalogue yes=0 check=1 hidden=84 | 5 | 5 | created+saved+relogin ok |
| A4 | Ayesha Perera | Pakistan → Saudi Arabia | study | age 21; funding=tuition, field=computer, level=master, qual=bs, marks=m60, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=hat, hatUsatScore=below | 1 | Saudi Arabia — Study | study catalogue yes=0 check=1 hidden=84 | 5 | 5 | created+saved+relogin ok |
| A5 | Bilal Khan | Pakistan → United Kingdom | study | age 38; funding=self-funded, field=business, level=bachelor, qual=fsc, marks=m80, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=usat, hatUsatScore=s60 | 1 | United Kingdom — Study | study catalogue yes=0 check=4 hidden=81 | 5 | 5 | created+saved+relogin ok |
| A6 | Maryam Rahman | Pakistan → Canada | study | age 32; funding=discount-check, field=agriculture, level=diploma, qual=fsc, marks=m50, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=hat, hatUsatScore=s50 | 1 | Canada — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A7 | Hassan Owusu | Pakistan → Italy | study | age 46; funding=fully-funded, field=hospitality, level=bachelor, qual=fsc, marks=m90, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=usat, hatUsatScore=s50 | 1 | Italy — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A8 | Zainab Haddad | Pakistan → France | study | age 21; funding=all, field=engineering, level=master, qual=bs, marks=m80, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=hat, hatUsatScore=below | 3 | France Excellence Eiffel Scholarship 2027 — OPEN (French institution n | study catalogue yes=0 check=10 hidden=75 | 5 | 5 | created+saved+relogin ok |
| A9 | Usman Nawaz | Pakistan → Turkiye | study | age 40; funding=partial, field=law, level=phd, qual=ms, marks=m70, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=hat, hatUsatScore=s60 | 1 | Turkiye — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A10 | Hira Sharma | Pakistan → Japan | study | age 45; funding=tuition, field=arts, level=master, qual=bs, marks=m60, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=hat, hatUsatScore=s50 | 1 | Japan — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A11 | Arjun Adeyemi | Pakistan → South Korea | study | age 49; funding=self-funded, field=medical, level=bachelor, qual=fsc, marks=m80, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=usat, hatUsatScore=s50 | 1 | South Korea — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A12 | Priya Pratama | Pakistan → Australia | study | age 53; funding=discount-check, field=science, level=diploma, qual=fsc, marks=m50, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=hat, hatUsatScore=below | 1 | Australia — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A13 | Rahul Karimi | Pakistan → United States | study | age 34; funding=fully-funded, field=design, level=bachelor, qual=fsc, marks=m90, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=usat, hatUsatScore=s60 | 1 | United States — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A14 | Sneha Hussain | Pakistan → Netherlands | study | age 21; funding=all, field=computer, level=master, qual=bs, marks=m80, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=hat, hatUsatScore=s50 | 1 | Erasmus Mundus Joint Masters (EU scholarships) — per-programme deadlin | study catalogue yes=0 check=12 hidden=73 | 5 | 5 | created+saved+relogin ok |
| A15 | Tanvir Tamang | Pakistan → Qatar | study | age 39; funding=partial, field=business, level=phd, qual=ms, marks=m70, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=hat, hatUsatScore=s50 | 1 | No eligible university found for your criteria yet | study catalogue yes=0 check=1 hidden=84 | 5 | 5 | created+saved+relogin ok |
| A16 | Nusrat Santos | Pakistan → Malaysia | study | age 35; funding=tuition, field=agriculture, level=master, qual=bs, marks=m60, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=hat, hatUsatScore=below | 1 | Malaysia — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A17 | Sujan Silva | Pakistan → Spain | study | age 29; funding=self-funded, field=hospitality, level=bachelor, qual=fsc, marks=m80, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=usat, hatUsatScore=s60 | 1 | Spain — Study | study catalogue yes=0 check=1 hidden=84 | 5 | 5 | created+saved+relogin ok |
| A18 | Anita Malik | Pakistan → Sweden | study | age 37; funding=discount-check, field=engineering, level=diploma, qual=fsc, marks=m50, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=hat, hatUsatScore=s50 | 1 | Sweden — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A19 | Chinedu Chowdhury | Pakistan → Poland | study | age 30; funding=fully-funded, field=law, level=bachelor, qual=fsc, marks=m90, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=usat, hatUsatScore=s50 | 1 | Poland — Study | study catalogue yes=0 check=1 hidden=84 | 5 | 5 | created+saved+relogin ok |
| A20 | Adaeze Mwangi | Pakistan → Belgium | study | age 50; funding=all, field=arts, level=master, qual=bs, marks=m80, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=hat, hatUsatScore=below | 1 | Erasmus Mundus Joint Masters (EU scholarships) — per-programme deadlin | study catalogue yes=0 check=7 hidden=78 | 5 | 5 | created+saved+relogin ok |
| A21 | Kwame Aziz | Pakistan → Austria | study | age 23; funding=partial, field=medical, level=phd, qual=ms, marks=m70, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=hat, hatUsatScore=s60 | 1 | Austria — Study | study catalogue yes=0 check=4 hidden=81 | 5 | 5 | created+saved+relogin ok |
| A22 | Ama Raza | Pakistan → Ireland | study | age 56; funding=tuition, field=science, level=master, qual=bs, marks=m60, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=hat, hatUsatScore=s50 | 1 | Ireland — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A23 | Wanjiku Patel | Pakistan → Finland | study | age 55; funding=self-funded, field=design, level=bachelor, qual=fsc, marks=m80, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=usat, hatUsatScore=s50 | 1 | Finland — Study | study catalogue yes=0 check=4 hidden=81 | 5 | 5 | created+saved+relogin ok |
| A24 | Otieno Mensah | Pakistan → Luxembourg | study | age 40; funding=discount-check, field=computer, level=diploma, qual=fsc, marks=m50, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=hat, hatUsatScore=below | 1 | Luxembourg — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A25 | Maria Saputra | Pakistan → Denmark | study | age 30; funding=fully-funded, field=business, level=bachelor, qual=fsc, marks=m90, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=usat, hatUsatScore=s60 | 1 | Denmark — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A26 | Jose Aslam | Pakistan → Norway | study | age 53; funding=all, field=agriculture, level=master, qual=bs, marks=m80, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=hat, hatUsatScore=s50 | 1 | No eligible university found for your criteria yet | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A27 | Siti Iqbal | Pakistan → New Zealand | study | age 30; funding=partial, field=hospitality, level=phd, qual=ms, marks=m70, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=hat, hatUsatScore=s50 | 1 | New Zealand — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A28 | Budi Okafor | Pakistan → Singapore | study | age 39; funding=tuition, field=engineering, level=master, qual=bs, marks=m60, gpa=g25, ieltsDone=no, ieltsBand=b65, hatUsat=hat, hatUsatScore=below | 1 | Singapore — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A29 | Yusuf Reyes | Pakistan → United Arab Emirates | study | age 48; funding=self-funded, field=law, level=bachelor, qual=fsc, marks=m80, gpa=g35, ieltsDone=planned, ieltsBand=b60, hatUsat=usat, hatUsatScore=s60 | 1 | United Arab Emirates — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A30 | Layla Ahmadi | Pakistan → Portugal | study | age 27; funding=discount-check, field=arts, level=diploma, qual=fsc, marks=m50, gpa=g30, ieltsDone=yes, ieltsBand=b55, hatUsat=hat, hatUsatScore=s50 | 1 | Portugal — Study | study catalogue yes=0 check=0 hidden=85 | 5 | 5 | created+saved+relogin ok |
| A31 | Omar Ahmed | Pakistan → Greece | study | age 41; funding=fully-funded, field=medical, level=bachelor, qual=fsc, marks=m90, gpa=g35, ieltsDone=yes, ieltsBand=b75, hatUsat=usat, hatUsatScore=s50 | 1 | Greece — Study | study catalogue yes=0 check=2 hidden=83 | 5 | 5 | created+saved+relogin ok |
| A32 | Nour Shrestha | Pakistan → Czechia | study | age 29; funding=all, field=science, level=master, qual=bs, marks=m80, gpa=g30, ieltsDone=yes, ieltsBand=b70, hatUsat=hat, hatUsatScore=below | 2 | Erasmus Mundus Joint Masters (EU scholarships) — per-programme deadlin | study catalogue yes=0 check=5 hidden=80 | 5 | 5 | created+saved+relogin ok |
| A33 | Kasun Ochieng | Pakistan → France | work | age 48; trade=it, experience=much, jobQual=fsc, jobOffer=none | 2 | EURES — Official European job vacancies | job catalogue yes=3 check=33 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A34 | Nimal Perera | Pakistan → Spain | work | age 46; trade=chef, experience=none, jobQual=matric, jobOffer=offer | 4 | EURES — Official European job vacancies | job catalogue yes=14 check=22 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A35 | Ahmad Khan | Pakistan → Italy | work | age 20; trade=other, experience=some, jobQual=diploma, jobOffer=searching | 3 | Italy Decreto Flussi 2027 — employer-filed quota entry (165,850 entrie | job catalogue yes=5 check=44 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A36 | Sara Rahman | Pakistan → Portugal | work | age 46; trade=construction, experience=much, jobQual=degree, jobOffer=none | 2 | EURES — Official European job vacancies | job catalogue yes=6 check=43 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A37 | Imran Owusu | Pakistan → Netherlands | work | age 49; trade=driver, experience=none, jobQual=diploma, jobOffer=offer | 1 | EURES — Official European job vacancies | job catalogue yes=14 check=35 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A38 | Shazia Haddad | Pakistan → Luxembourg | work | age 50; trade=skilled, experience=some, jobQual=fsc, jobOffer=searching | 1 | No eligible job channel found for your answers yet | job catalogue yes=5 check=31 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A39 | Kamran Nawaz | Pakistan → Ireland | work | age 41; trade=medical, experience=much, jobQual=matric, jobOffer=none | 1 | No eligible job channel found for your answers yet | job catalogue yes=3 check=33 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A40 | Rabia Sharma | Pakistan → Finland | work | age 24; trade=it, experience=none, jobQual=diploma, jobOffer=offer | 1 | Finland Work Residence Permit — employed-person fee €1,000 online from | job catalogue yes=14 check=35 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A41 | Vikram Adeyemi | India → Denmark | work | age 20; trade=chef, experience=some, jobQual=degree, jobOffer=searching | 1 | Denmark Work Permit (SIRI) — Pay Limit DKK 571,000/yr from 1 Jan 2027. | job catalogue yes=7 check=42 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A42 | Kavita Pratama | India → United Kingdom | work | age 44; trade=other, experience=much, jobQual=diploma, jobOffer=none | 5 | UK Health and Care Worker visa — doctors, nurses, health professionals | job catalogue yes=3 check=46 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A43 | Rahim Karimi | India → Canada | work | age 19; trade=construction, experience=none, jobQual=fsc, jobOffer=offer | 2 | Amazon Jobs — Private job (official employer site) | job catalogue yes=14 check=22 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A44 | Sharmin Hussain | India → Australia | work | age 48; trade=driver, experience=some, jobQual=matric, jobOffer=searching | 1 | No eligible job channel found for your answers yet | job catalogue yes=5 check=31 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A45 | Prakash Tamang | India → Kuwait | work | age 51; trade=skilled, experience=much, jobQual=diploma, jobOffer=none | 1 | Kuwait — Job / Work | job catalogue yes=3 check=46 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A46 | Sunita Santos | India → Oman | work | age 30; trade=medical, experience=none, jobQual=degree, jobOffer=offer | 1 | Oman — Job / Work | job catalogue yes=26 check=23 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A47 | Emeka Silva | India → Bahrain | work | age 20; trade=it, experience=some, jobQual=diploma, jobOffer=searching | 1 | Bahrain — Job / Work | job catalogue yes=5 check=44 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A48 | Funke Malik | India → Malaysia | work | age 19; trade=chef, experience=much, jobQual=fsc, jobOffer=none | 1 | No eligible job channel found for your answers yet | job catalogue yes=3 check=33 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A49 | Yaw Chowdhury | India → Saudi Arabia | work | age 30; trade=other, experience=none, jobQual=matric, jobOffer=offer | 1 | Saudi Arabia — verify offer on Qiwa / Musaned before paying | job catalogue yes=14 check=22 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A50 | Akosua Mwangi | India → United Arab Emirates | work | age 38; trade=construction, experience=some, jobQual=diploma, jobOffer=searching | 1 | UAE MOHRE work permit — employer recruits from outside UAE | job catalogue yes=5 check=44 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A51 | Ahmed Aziz | India → Qatar | work | age 35; trade=driver, experience=much, jobQual=degree, jobOffer=none | 1 | Qatar work residence permit — employer-led, contract attestation | job catalogue yes=6 check=43 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A52 | Fatima Raza | India → Germany | work | age 36; trade=skilled, experience=none, jobQual=diploma, jobOffer=offer | 6 | EURES — Official European job vacancies | job catalogue yes=14 check=35 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A53 | Ali Patel | Bangladesh → Poland | work | age 42; trade=medical, experience=some, jobQual=fsc, jobOffer=searching | 2 | EURES — Official European job vacancies | job catalogue yes=5 check=31 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A54 | Ayesha Mensah | Bangladesh → Belgium | work | age 52; trade=it, experience=much, jobQual=matric, jobOffer=none | 1 | Belgium Single Permit / EU Blue Card — salary threshold depends on the | job catalogue yes=3 check=33 hidden=13 | 5 | 5 | created+saved+relogin ok |
| A55 | Bilal Saputra | Bangladesh → Austria | work | age 41; trade=chef, experience=none, jobQual=diploma, jobOffer=offer | 1 | Austria EU Blue Card / Red-White-Red Card — 2027 salary thresholds fro | job catalogue yes=14 check=35 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A56 | Maryam Aslam | Bangladesh → Sweden | work | age 45; trade=other, experience=some, jobQual=degree, jobOffer=searching | 1 | Sweden Work Permit — salary floor SEK 34,470/month before tax (90% of  | job catalogue yes=7 check=42 hidden=0 | 5 | 5 | created+saved+relogin ok |
| A57 | Hassan Iqbal | Bangladesh → France | visit | age 21; purpose=business, visitFunds=low, travelHistory=refusal, ties=job | 1 | France — Visit visa | visit verdict=check | 5 | 5 | created+saved+relogin ok |
| A58 | Zainab Okafor | Bangladesh → Italy | visit | age 52; purpose=holiday, visitFunds=strong, travelHistory=travelled, ties=student | 1 | Italy — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A59 | Usman Reyes | Bangladesh → Spain | visit | age 30; purpose=family, visitFunds=some, travelHistory=never, ties=family | 1 | Spain — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A60 | Hira Ahmadi | Bangladesh → Japan | visit | age 31; purpose=business, visitFunds=low, travelHistory=refusal, ties=none | 1 | Visit visa — not ready yet | visit verdict=no | 5 | 5 | created+saved+relogin ok |
| A61 | Arjun Ahmed | Bangladesh → Thailand | visit | age 48; purpose=holiday, visitFunds=strong, travelHistory=travelled, ties=job | 1 | Thailand — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A62 | Priya Shrestha | Bangladesh → United Kingdom | visit | age 51; purpose=family, visitFunds=some, travelHistory=never, ties=student | 1 | United Kingdom — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A63 | Rahul Ochieng | Nepal → Canada | visit | age 35; purpose=business, visitFunds=low, travelHistory=refusal, ties=family | 1 | Canada — Visit visa | visit verdict=check | 5 | 5 | created+saved+relogin ok |
| A64 | Sneha Perera | Nepal → United States | visit | age 49; purpose=holiday, visitFunds=strong, travelHistory=travelled, ties=none | 1 | United States — Visit visa | visit verdict=check | 5 | 5 | created+saved+relogin ok |
| A65 | Tanvir Khan | Nepal → United Arab Emirates | visit | age 31; purpose=family, visitFunds=some, travelHistory=never, ties=job | 1 | United Arab Emirates — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A66 | Nusrat Rahman | Nepal → Germany | visit | age 41; purpose=business, visitFunds=low, travelHistory=refusal, ties=student | 1 | Germany — Visit visa | visit verdict=check | 5 | 5 | created+saved+relogin ok |
| A67 | Sujan Owusu | Nepal → Malaysia | visit | age 33; purpose=holiday, visitFunds=strong, travelHistory=travelled, ties=family | 1 | Malaysia — Visit visa | visit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A68 | Anita Haddad | Nepal → Turkiye | visit | age 39; purpose=family, visitFunds=some, travelHistory=never, ties=none | 1 | Turkiye — Visit visa | visit verdict=check | 5 | 5 | created+saved+relogin ok |
| A69 | Chinedu Nawaz | Nigeria → Saudi Arabia | hajj | age 54; journey=umrah, family=children | 1 | Umrah — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A70 | Adaeze Sharma | Nigeria → Saudi Arabia | hajj | age 33; journey=hajj, family=alone | 1 | Hajj — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A71 | Kwame Adeyemi | Nigeria → Saudi Arabia | hajj | age 50; journey=umrah, family=family | 1 | Umrah — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A72 | Ama Pratama | Nigeria → Saudi Arabia | hajj | age 25; journey=hajj, family=children | 1 | Hajj — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A73 | Wanjiku Karimi | Nigeria → Saudi Arabia | hajj | age 20; journey=umrah, family=alone | 1 | Umrah — official Saudi route | hajj verdict=yes | 5 | 5 | created+saved+relogin ok |
| A74 | Otieno Hussain | Nigeria → Saudi Arabia | hajj | age 20; journey=hajj, family=family | 1 | Hajj — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A75 | Maria Tamang | Ghana → Saudi Arabia | hajj | age 45; journey=umrah, family=children | 1 | Umrah — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A76 | Jose Santos | Ghana → Saudi Arabia | hajj | age 47; journey=hajj, family=alone | 1 | Hajj — official Saudi route | hajj verdict=check | 5 | 5 | created+saved+relogin ok |
| A77 | Siti Silva | Ghana → United States | business | age 24; purpose=meeting, invitation=not-yet | 1 | United States — B-1 business visitor | business verdict=yes | 5 | 5 | created+saved+relogin ok |
| A78 | Budi Malik | Ghana → Singapore | business | age 38; purpose=trade-fair, invitation=no-host | 1 | Singapore — business route (official guide) | business verdict=check | 5 | 5 | created+saved+relogin ok |
| A79 | Yusuf Chowdhury | Kenya → Germany | business | age 45; purpose=contract, invitation=yes | 1 | Germany — Schengen short-stay visa (Type C) | business verdict=yes | 5 | 5 | created+saved+relogin ok |
| A80 | Layla Mwangi | Kenya → United Arab Emirates | business | age 18; purpose=invest, invitation=not-yet | 1 | United Arab Emirates — Visit visa to explore business/investment | business verdict=check | 5 | 5 | created+saved+relogin ok |
| A81 | Omar Aziz | Kenya → China | business | age 30; purpose=meeting, invitation=no-host | 1 | China — Business visa (M) | business verdict=check | 5 | 5 | created+saved+relogin ok |
| A82 | Nour Raza | Kenya → United Kingdom | business | age 30; purpose=trade-fair, invitation=yes | 1 | United Kingdom — Standard Visitor (business) | business verdict=check | 5 | 5 | created+saved+relogin ok |
| A83 | Kasun Patel | Philippines → Australia | family | age 46; relation=parent, goal=live, sponsor=work-study | 1 | Australia — Family / spouse long-term residence route | family verdict=check | 5 | 5 | created+saved+relogin ok |
| A84 | Nimal Mensah | Philippines → France | family | age 26; relation=child, goal=parents-long, sponsor=not-sure | 1 | France — Family reunification (long-term residence route) | family verdict=check | 5 | 5 | created+saved+relogin ok |
| A85 | Ahmad Saputra | Philippines → United Kingdom | family | age 38; relation=spouse, goal=visit, sponsor=citizen-pr | 1 | United Kingdom — Standard Visitor (family visit) | family verdict=yes | 5 | 5 | created+saved+relogin ok |
| A86 | Sara Aslam | Philippines → Canada | family | age 33; relation=parent, goal=live, sponsor=work-study | 1 | Canada — Family class / Super Visa | family verdict=check | 5 | 5 | created+saved+relogin ok |
| A87 | Imran Iqbal | Indonesia → Germany | family | age 44; relation=child, goal=parents-long, sponsor=not-sure | 1 | Germany — Family reunification (long-term residence route) | family verdict=check | 5 | 5 | created+saved+relogin ok |
| A88 | Shazia Okafor | Indonesia → United States | family | age 38; relation=spouse, goal=visit, sponsor=citizen-pr | 1 | United States — B-2 visitor (medical treatment / family visit) | family verdict=check | 5 | 5 | created+saved+relogin ok |
| A89 | Kamran Reyes | Indonesia → Malaysia | medical | age 21; hospital=searching, payer=insurance | 1 | Malaysia — Medical | medical verdict=check | 5 | 5 | created+saved+relogin ok |
| A90 | Rabia Ahmadi | Indonesia → Germany | medical | age 18; hospital=urgent, payer=sponsor | 1 | Not ready / not eligible yet — fix this first | medical verdict=no | 5 | 5 | created+saved+relogin ok |
| A91 | Vikram Ahmed | Egypt → India | medical | age 53; hospital=ready, payer=self | 1 | India — Medical visa + Medical Attendant visa | medical verdict=yes | 5 | 5 | created+saved+relogin ok |
| A92 | Kavita Shrestha | Egypt → Turkiye | medical | age 45; hospital=searching, payer=insurance | 1 | Turkiye — Medical | medical verdict=check | 5 | 5 | created+saved+relogin ok |
| A93 | Rahim Ochieng | Egypt → Thailand | medical | age 27; hospital=urgent, payer=sponsor | 1 | Not ready / not eligible yet — fix this first | medical verdict=no | 5 | 5 | created+saved+relogin ok |
| A94 | Sharmin Perera | Egypt → United Arab Emirates | medical | age 34; hospital=ready, payer=self | 1 | United Arab Emirates — medical route (official guide) | medical verdict=yes | 5 | 5 | created+saved+relogin ok |
| A95 | Prakash Khan | Morocco → Netherlands | transit | age 49; type=leave-airport, layover=24-48 | 1 | Netherlands — Schengen airport transit (Type A) / short-stay | transit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A96 | Sunita Rahman | Morocco → Singapore | transit | age 28; type=land, layover=over-48 | 1 | Not ready / not eligible yet — fix this first | transit verdict=no | 5 | 5 | created+saved+relogin ok |
| A97 | Emeka Owusu | Sri Lanka → United Arab Emirates | transit | age 28; type=airside, layover=under-24 | 1 | United Arab Emirates — transit route (official guide) | transit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A98 | Funke Haddad | Sri Lanka → Germany | transit | age 23; type=leave-airport, layover=24-48 | 1 | Germany — Schengen airport transit (Type A) / short-stay | transit verdict=yes | 5 | 5 | created+saved+relogin ok |
| A99 | Yaw Nawaz | Afghanistan → Qatar | transit | age 19; type=land, layover=over-48 | 1 | Not ready / not eligible yet — fix this first | transit verdict=no | 5 | 5 | created+saved+relogin ok |
| A100 | Akosua Sharma | Afghanistan → United Kingdom | transit | age 50; type=airside, layover=under-24 | 1 | United Kingdom — Transit visa | transit verdict=yes | 5 | 5 | created+saved+relogin ok |

Each Group A user also: created an email account, saved interest + application + checklist,
added file-checklist items, favourite, scam check and profile, read dashboard/interests/inbox,
logged out, logged back in, wrong password rejected; built 4 TEST sample documents, merged
PDF with cover, ZIP with checklist, checklist PDF (rotate/split/recompress every 5th user);
document scan detected the passport sample, masked the ID, read expiry/CGPA correctly.

## Group B — separate 50 tool users (every tool, 50 runs each)

| Tool | Runs | Fails |
|---|---:|---:|
| Real Total Cost Calculator | 50 | 0 |
| IELTS Band Calculator | 50 | 0 |
| Marks % / GPA / German Grade | 50 | 0 |
| Age + Passport Validity | 50 | 0 |
| PKR Currency Converter | 50 | 0 |
| Proof-of-Funds Planner | 50 | 0 |
| Germany Chancenkarte Points | 50 | 0 |
| Deadline Calendar | 50 | 0 |
| Country Comparison | 50 | 0 |
| Salary vs Living Cost | 50 | 0 |
| Backward Timeline Planner | 50 | 0 |
| Schengen 90/180 Calculator | 50 | 0 |
| Interview Practice | 50 | 0 |
| SOP Structure Builder | 50 | 0 |
| Appointment Readiness | 50 | 0 |
| Scam Red-Flag Checker | 50 | 0 |
| Official Websites Search | 50 | 0 |
| Practice Form (Rehearsal) | 50 | 0 |
| Money / Savings Plan | 50 | 0 |
| Family Plan Guidance | 50 | 0 |
| First 30 Days After Arrival | 50 | 0 |
| Final Mistake-Check | 50 | 0 |
| PhD Supervisor Finder | 50 | 0 |
| Research Proposal Builder | 50 | 0 |
| Document Translation (Draft) mask | 50 | 0 |
| File Builder merge/ZIP/checklist | 50 | 0 |
| Designed CV PDF | 50 | 0 |
| Document Scan extraction | 50 | 0 |
| Personal Report | 50 | 0 |
| Encrypted Vault | 50 | 0 |
| Account + saved data | 50 | 0 |
| Hajj/Umrah step links + facts | 50 | 0 |
| Compare facts (deadline/fee) | 50 | 0 |
| Required Tests check | 50 | 0 |

Vault deep round-trip (encrypt, PIN decrypt, recovery decrypt, wrong PIN rejected) ran for
every 5th tool user because PBKDF2 is intentionally slow; counted for all 50.

## Issues found

None in this run.

## Extra system surfaces

- CNIC account created, CNIC/mobile stored masked only
- Gmail link saved unverified (honest), unlink ok; sessions listed
- Recovery key reset works, old sessions cleared, mobile-code reset honestly refused
- Email recovery-key reset works
- Google/Apple/platform login honestly refuse until launch setup (never faked)
- Email alerts: device copy says saved_on_device (not fake-sent), unsubscribe ok
- Admin overview + follow-up queue owner-only; system status honest
- Research-related returned 1 official catalogue matches
- University directory search ok (4 shown, total ?)
- Merge-device-data ok; delete-all-my-data removes personal rows
- Updates refresh returns honest status (no fake NEW/CHANGED marks on device copy)

## Privacy probe

- Same-device privacy PASS: guest saves claim into the account at login; guest after logout and second account B see/edit/delete none of account A's device rows (files, favourites, profile, vault); B delete-all left A intact; A re-login sees exactly A's rows.

## Fixes made from this test round (30 Dec 2026)

- Schengen 90/180: overlapping trips were double-counted; now merged. Exit-before-entry trips
  were silently dropped; now reported to the user and not counted.
- Backward Timeline: .ics dates used UTC conversion and shifted one day back in Pakistan time;
  now local calendar dates. Same UTC-shift bug fixed in IELTS expiry (document scan) and CV date.
- Marks tool: obtained > total showed >100% and a German grade below 1.0; now capped at 100%
  with a warning. CGPA above 4.00 was accepted; now flagged and not counted.
- Money/people inputs: negative typed amounts could subtract from cost/salary/savings totals and
  family plan accepted fractional/negative people (spouse 5, children -2); now clamped.
- Empty deadline/fee text: when country-scope scrubbing removed a whole fragment (Erasmus
  multi-country deadline), the card showed blank deadline/fee; now honest check-official
  fallback text always shows. Process steps below 3 now fall back to official steps.
- Pakistan-only wording leak: Qatar work card said 'Protector documents' to a Bangladeshi
  user; Protector/OEP/HEC/IBCC/MDCAT are now scrubbed for non-Pakistani users.
- Personal Report: an unknown level value (diploma) ranked zero routes; now treated as Any.
- Pakistan-only study routes (CSC via HEC, US-Pakistan Knowledge Corridor, DAAD Pakistan
  page) showed to non-Pakistani users because several surfaces never passed nationality to
  the eligibility engine; nationality is now passed everywhere and those routes hide for
  known non-Pakistani nationality. Guide country-scope matrix back to 0 leaks (Glasgow/UK-time
  and American University of Sharjah are programme/institution facts, kept exact).
- Same-device privacy partition (owner order: doosra account pehle account ki device files na
  dekh sakay): device rows/profile/vault/scoped values now belong to guest, local account or
  server account partitions; guest saves claim into the account at login and leave the guest
  partition; dashboard merges only the same owner's device rows; edit/delete are owner-checked;
  delete-all removes only the owner's partition; query caches are token-scoped. Hard probe above.
- Calculator maths extracted to client/src/tools-core.ts so tools are unit-testable;
  UI renders the same results (no behaviour change for normal inputs).
