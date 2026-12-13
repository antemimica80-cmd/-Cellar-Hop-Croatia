# Specifikacija (sažetak)

Cijela odobrena specifikacija: https://claude.ai/artifact/JojApY6ux4RhwFB9SqXU2q

## Faze izrade
| Faza | Sadržaj | Status |
| --- | --- | --- |
| 0 Temelji | Next.js, Supabase, prijava vinara, jezici EN/DE/HR, shema baze | gotovo |
| 1 Katalog i ponuda | Profili vinarija i degustacija, galerija, karta, katalog lokacija, sorti i popularnih mjesta, filteri | javni dio u izradi; uređivanje profila za vinare slijedi |
| 2 Rezervacije | Kalendar i termini, instant, upit i hibridno, upit na više vinarija, obavijesti i podsjetnici | |
| 3 Plaćanja i isplate | Stripe Connect, vaučer, isplata 24 h nakon degustacije, otkazivanje, reklamacije | čeka odgovor knjigovođe |
| 4 Recenzije i rangiranje | Recenzija u 4 kategorije, pametno rangiranje, vrijeme odgovora, administracija | |
| 5 Pilot i lansiranje | Vicelić, zatim prvih 30 vinarija, javno lansiranje u travnju 2027. | |

## Odluke (13. 12. 2026.)
- Isplata vinaru 24 h nakon degustacije.
- Besplatno otkazivanje za gosta do 48 h prije termina.
- Rezervacija moguća bez korisničkog računa gosta.

## Gosti i dizajn (Ante, 13. 12. 2026.)
- Gosti: većinom Amerikanci, zatim Britanci i ostali Europljani; mobitel, rezervacija dan-dva prije, kruzeri i kratki boravci (Dubrovnik, Split, Hvar).
- Glavni jezik američki engleski; njemački i hrvatski kasnije. Cijene u eurima uz približan iznos u dolarima (`NEXT_PUBLIC_USD_PER_EUR`, zadano tečaj ECB-a 10. 12. 2026.: 1,0855).
- Odmah vidljivo: recenzije, što je uključeno, trajanje, kako doći, prijevoz, privatna tura, otkazivanje (besplatno do 48 h).
- Sorte objašnjene jednostavno (Plavac mali: Zinfandel mu je jedan od roditelja, DNK analiza UC Davis).
- Osjećaj: premium, topao, autentičan obiteljski podrum, bez kiča. Kamen, suhozidi, terase iznad mora, konobe, bačve, zalazak. Fotografija nosi dizajn (do pravih fotografija: ilustracija).
- Uzori: Airbnb Experiences, CellarPass, Tock, Winedering.
- Polja u bazi: `experiences.includes_*`, `private_available`, `transfer_available`, `transfer_note_*`, `wineries.getting_there_*` (migracija 20261213120000).
