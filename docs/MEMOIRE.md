# Mémoire du projet Complices

Ce fichier sert de mémoire entre les sessions de travail. Une nouvelle session commence par le lire, puis le met à jour en fin de session (état, décisions, prochaines étapes).

Dernière mise à jour : 31 décembre 2026 (version 1.0.0 des stores).

## Liens

- Site (version de référence) : https://thelexaa.github.io/Complices/
- Dépôt : https://github.com/thelexaa/Complices (public, publication automatique à chaque envoi sur `main`)
- Ancienne version sur claude.ai (page privée, jeu en ligne réservé aux comptes Claude invités) : https://claude.ai/artifact/RoKvPbCPGPEVzsVTKPXzDV
- Études, plans et rapports d'audit : dépôt **privé** `thelexaa/complices-etudes` (à ajouter à la session pour les relire). Rapports de la v1.2 : `08-pipeline-v1.2/`. Le script `verify_quotes.py` y est aussi.
- Version 1.3 (même dépôt privé, `10-stores/`) : `PLAN.md` (avec journal), rapports, `fiche/`, `visuels/`, `GUIDE-PUBLICATION.md`.
- Release 1.0 (même dépôt privé, `12-release-1.0/`) : `PLAN-RELEASE.md` (journal), rapports et audits. Fiches et visuels en/pt dans `10-stores/`.
- Détail des changements : `docs/CHANGELOG.md`.

## Bêta multilingue (branche `beta/i18n`, historique)

- 25 et 26 décembre 2026 : app à part « Complices Beta » (`io.github.thelexaa.complices.beta`), achats simulés, avis des testeurs gardés sur le téléphone (clé `complices.intl.v1`). Audits P3 à 9,5 en six tours.
- Validée par le propriétaire et intégrée à la production le 30 décembre. Le retour de testeur et les garde-fous bêta restent sur `beta/i18n`, pour de futures bêtas (voir `BETA.md` sur cette branche, et `11-beta-i18n/` du dépôt privé).
- La bêta reste publiée sous `/beta/` (job `beta` de `pages.yml`, lecture seule, branche `beta/i18n`) pour que les testeurs au Portugal puissent encore copier leurs avis ; à retirer (supprimer le job `beta` et l'étape « Récupérer la bêta ») quand le propriétaire confirme que les avis sont récupérés.

## Comment on en est arrivé là

1. Étude de marché : applis du top américain sans équivalent en France, puis marché des jeux mobiles.
2. Étude de faisabilité de deux pistes, dont un jeu de soirée. Le blind test ciné et séries branché sur les plateformes de streaming a été écarté (impossible techniquement, illégal). Contrainte retenue : tout se passe dans l'appli, sans télé ni abonnement.
3. Dix concepts de jeux proposés ; retenus : Coup Monté, Trait pour Trait, Spécial Invités, Synchro.
4. Projet de jeu de bluff et potins proposé par le porteur du projet, intégré sous le nom **Mytho** et passé en premier.
5. Une seule appli, « Complices ». Ordre de sortie prévu au plan : Mytho, Spécial Invités, Coup Monté, Synchro, Trait pour Trait.
6. 16 décembre 2026 : prototype V1 bêta des 5 jeux, sans service à compte ni clé d'API. Mise en ligne sur GitHub Pages, signature « beta by TheLeXaa ».
7. 20 décembre 2026 : audit « œil neuf » par 5 agents indépendants (architecture, UX de soirée, game design, produit, QA adversaire), correctifs, 2 nouveaux jeux (La Mèche, Le Grand Écart), revue croisée par d'autres agents, revérification complète. Rapport complet dans le dépôt privé (« 07 - Audit œil neuf… »).

8. 24 décembre 2026 : version 1.2. Contenu entièrement réécrit et sourcé, nouvelle charte « Projecteur », pipeline multi-agents (voir la section dédiée plus bas).
9. 25 décembre 2026 : version 1.3, chantiers P0 de l'audit pour l'App Store et Google Play (applications natives, achats réels, fiche store). Travail sur la branche `claude/stores-p0`.
10. 25 et 26 décembre 2026 : bêta multilingue sur `beta/i18n`.
11. 30 et 31 décembre 2026 : release 1.0 multilingue sur `claude/release-1.0` (intégration, balayage i18n, fiches en et pt, trois tours d'audit et de corrections).

## État actuel (version 1.0.0 des stores)

- Version finale en français, anglais (en-US) et portugais (pt-PT), avec réglage de langue et mode Auto. Guide : `docs/i18n.md`.
- Le 31 décembre 2026, la release 1.0 multilingue est sur `main` (522c88b) : `check` vert (400 tests), CI Android verte, site trilingue publié, 12 pages légales en ligne (200), `/beta/` toujours en ligne, page claude.ai mise à jour. Rapport : `12-release-1.0/RAPPORT-FINAL.md` (dépôt privé des études). iOS n'a encore jamais été compilé, faute de runner macOS GitHub.
- Trois builds : artefact, web (`NET=peer`) et natif (`NET=native`, Capacitor 9.2, projets `android/` et `ios/`, iPhone seulement). Le natif masque le mode en ligne et porte une CSP.
- Code natif dans `src/native/` uniquement, avec repli web. Capacitor n'est jamais importé ailleurs.
- Achats réels dans le natif (`@capgo/native-purchases`), validés sur le téléphone seulement. Règle : accorder, sauvegarder, puis terminer. Simulés sur le web et l'artefact.
- CI : `android.yml` (APK et AAB non signé à chaque envoi, AAB signé avec les secrets) et `ios.yml` (image `xcode-27`, simulateur, TestFlight avec une clé API). Actions épinglées par SHA, jobs signés dans l'environnement `release`. Node 24 pour la CLI Capacitor.
- Vérification (`6fe0ac1`) : `npm run check` vert, 400 tests unitaires, 15 scénarios, 296 paires de contraste, 0 violation a11y, balayage i18n réussi ; APK de debug compilé. iOS jamais compilé.
- Fiches store en trois langues dans `10-stores/` (« Complices : jeux de soirée », « Complices: Party Games », « Complices: Jogos de Grupo »).

### Notes d'audit finales

Performances 10/10. Toutes les autres catégories 9,5/10 : code et architecture, sécurité, UI/UX, anglais, portugais, Apple, Google, métadonnées et fiches, QA. Détail dans `R4-t3-*.md` (UI/UX, QA, fiches, sur `6fe0ac1`) et `R4-t2-*.md` (les autres, sur `26d4b02`).

### Socle de la version 1.2

- Contenu : faits prouvés par une phrase de fr.wikipedia.org (`quote`), vérifiée mot pour mot par `verify_quotes.py`. Faits contestés : `caveat` affiché avec la source. JSON dans `src/content/data/*.json`, validé par `tests/content.test.ts`, champs de contrôle retirés au build par `stripContentQa`.
- Volumes : Mytho 50 faits et 40 potins gratuits, 20 potins « Dossiers », 21 questions « Famille & fêtes ». Invités 50 questions (25 en duel). Mèche 130 thèmes. Écart 105 dilemmes. Synchro 100 mots et 10 contraintes. Trait 160 mots. Coup Monté 90 missions.
- Charte « Projecteur » : ambiance Auto / Salon / Jour, gélatine et gobo par jeu, polices embarquées, joueurs reconnus par une forme, un seul bouton ambre par écran.
- Accessibilité : 288 paires de couleurs vérifiées, 36 écrans audités dans les deux thèmes, 0 violation.
- Lighthouse sur le site en ligne (mobile, 24 décembre 2026) : performance 98, accessibilité 100, bonnes pratiques 100, SEO 100.
- Pack « Limite limite » renommé « Après minuit ».
- Détail : `docs/CHANGELOG.md`.

## Contenu (socle de la bêta 1.1)

- 7 jeux, tous jouables en se passant un seul téléphone : Mytho, La Mèche, Le Grand Écart, Spécial Invités, Synchro, Trait pour Trait, Coup Monté. Mytho se joue aussi chacun sur son téléphone (salle, code, QR, connexion directe PeerJS).
- Pause et reprise de chaque partie depuis l'accueil ; écran de secours si un écran plante.
- Boutique : 3 packs, Pass soirée 24 h (2,99 €), Pass à vie (19,99 €), Complices+ (14,99 € par an), offre discrète en fin de partie. Paiement réel dans les applications natives seulement.
- Mesures de la bêta, locales, copiables depuis la boutique (« Mesures de la bêta »), hors build natif.

## Choix assumés

- Version finale trilingue (français, en-US, pt-PT) : validée par le propriétaire le 30 décembre 2026.
- Nom, identité visuelle et textes décidés en autonomie. La table bleu cobalt, les cartes papier et le ticket jaune de la bêta 1.1 ont été remplacés par la charte « Projecteur » en 1.2.
- Aucune donnée sur un serveur ; prénoms et parties restent sur le téléphone (hors partie en ligne).
- Jamais d'incitation à boire, de contact physique ou de gage humiliant.
- Les prix sont des hypothèses à tester en soirée (voir le rapport d'audit, expériences de monétisation).
- Ne pas mettre l'accent sur « sans alcool » dans l'app, la fiche ni le marketing, pour ne pas diviser la cible (décision du propriétaire, 25 décembre 2026). Le contenu reste sans alcool.
- Achats validés sur le téléphone seulement, sans serveur : contournables. Un pack ou un pass à vie n'est retiré que si le store le signale explicitement révoqué (`revocationDate`, iOS), jamais hors ligne ni sur une simple absence, pour ne pas priver un acheteur légitime. Google Play ne donne pas ce signal : sur Android, aucun pack n'est retiré.
- Build natif sans « bêta » ni « démo », signé « by TheLeXaa » (validé le 25 décembre 2026). Le web et l'artefact gardent « beta by TheLeXaa ».
- Vidéos d'aperçu non envoyées pour la 1.0 (ancienne interface, en français seul) : à refaire après la sortie, en trois langues.
- Région de développement iOS `en` : un iPhone dans une autre langue retombe sur l'anglais.

## Limites connues

- Aucun achat testé sur appareil ni en bac à sable. Avis, notification et navigateur système non testés sur appareil.
- iOS jamais compilé. AAB signé jamais produit. L'envoi TestFlight n'a jamais été essayé.
- Google Play ne donne pas d'expiration : un abonnement vu actif reste ouvert 35 jours sans nouvelle réponse du store.
- Pages légales (trois langues) : textes non relus par un juriste, champs `[À COMPLÉTER]`. Elles ne sont publiées que depuis `main`.
- Traductions non relues par des locuteurs natifs.
- En pt, plusieurs questions de Spécial Invités traduisent le français, mais aucun lien ne les relie (identifiants préfixés par langue, numéros non alignés) : après un changement de langue, une question déjà posée peut revenir.
- **Pas encore testé entre vrais téléphones sur des réseaux différents** (4G et Wi-Fi) : c'est le premier test à faire. Le serveur PeerJS gratuit et ses relais publics ne sont pas garantis.
- Contenus jamais joués en vrai : les votes de l'Écart et les tailles de la Mèche sont des estimations.
- Pas de test sur de vrais téléphones pour iOS, la vibration et `inert`.
- Le zéro barré d'Atkinson Hyperlegible Next dans les scores : aucune option de la police ne l'enlève.
- Spécial Invités : le lien d'invitation avant la soirée est simulé.
- Reporté (voir rapport) : manche « Mytho ou rien », Synchro en équipes, Spécial Invités sans saisie, serveur relais propre (exige un compte). Le réglage d'ambiance global est fait en 1.2.

## Prochaines étapes

Cosmétiques connus, non corrigés pour ne pas risquer de régression (à suivre après la sortie) :

- les notifications couvrent quelques secondes les boutons du tableau de bord de Coup Monté, et le prix d'un pack à 320 px ;
- les pastilles du duel de Synchro rétrécissent à 320 px ;
- un prénom extrême déborde dans le duel de Spécial Invités ;
- la mention d'ex æquo passe sur deux lignes ;
- les questions de Spécial Invités en pt peuvent se répéter après un changement de langue.

À faire par le propriétaire (liste : `10-stores/A-FAIRE-LANCEMENT.md`, détail : `GUIDE-PUBLICATION.md`) :

1. Comptes Apple Developer et Google Play Console, statut pour encaisser, informations fiscales et bancaires, statut de professionnel (DSA).
2. Dépôt renommé en `Complices` le 31 décembre 2026 : site https://thelexaa.github.io/Complices/, bêta sous `/beta/`, pages légales sous `/legal/` (fr, `en/`, `pt/`), toutes vérifiées en ligne. L'ancienne adresse `Complices.beta.v1` ne répond plus (Pages ne redirige pas) ; les données des téléphones sont conservées (même domaine).
3. Donner l'identité légale pour les champs `[À COMPLÉTER]` ; juriste si l'éditeur est établi au Portugal (NIF, Livro de Reclamações, RAL).
4. Créer l'app (`io.github.thelexaa.complices`) et les 6 produits, localisés en en-US et pt-PT ; abonnement avec essai de 3 jours, forfait `annual` sur Google Play. Transmettre l'adresse App Store (`STORE_URL_IOS`, `src/native/links.ts`).
5. Clé d'upload et secrets Android ; clé API et secrets iOS, dans l'environnement `release` protégé.
6. **Compilation iOS** : elle n'a jamais pu tourner, faute de runner macOS attribué par GitHub. Réessayer, ou compiler sur un Mac.
7. Fiches, captures, bannières et questionnaires ; vérifier les pages légales en ligne.
8. Tests sur appareil et en bac à sable (achat, annulation, restauration, remboursement, abonnement, mode avion, rappel, CSP, langue Auto) ; test fermé Google (12 testeurs pendant 14 jours, à vérifier).
9. Soumettre avec les notes de revue de `fiche/questionnaires.md`.
10. Bêta `/beta/` : demander aux testeurs de copier leurs avis restants, puis décider du retrait de `/beta/` (une modification de `pages.yml`).
11. Facultatif : supprimer `land0.png` et `land1.png` à la racine du dépôt.

Ensuite : soirées de test réelles (grille ci-dessous), mode en ligne entre réseaux différents, essais des contenus en vrai, vidéos d'aperçu en trois langues. Pistes : rituel d'ouverture, palmarès de soirée partageable, ton « régisseur » des libellés.

## Grille de retours

1. Premières impressions : accueil, identité visuelle, nom.
2. Mytho : rythme, règles, points, révélation, image de partage.
3. Chacun des 6 autres jeux : ce qui marche, ce qui bloque, ce qui manque.
4. Écran « Passe le téléphone » : pratique ou lourd ?
5. Boutique : prix, packs, moment où l'offre apparaît.
6. Textes : ton, formulations, contenus à couper ou à ajouter.
7. Mode en ligne : connexion, attente, déroulé.

## Pour travailler sur le code

`npm run check` lance tout : résidus de test, types, linter, tests unitaires et simulations, les trois builds et leurs poids, parcours des 7 jeux, scénarios limites, langues, contrastes, accessibilité, test en ligne à 3 navigateurs, test natif et balayage i18n. La CLI Capacitor demande Node 24. Détails techniques : `CLAUDE.md` et `README.md`.

## Pipeline de la version 1.2

Pipeline multi-agents séquentiel. Chaque agent critique le précédent et aucun ne valide son propre travail. Rapports dans `complices-etudes/08-pipeline-v1.2/` (dépôt privé).

- Contenu : A1 bible éditoriale, A2 auteurs, A3 critiques, A4 éditeurs, A5 intégration.
- Design : B1 directeur artistique, B2 designer UX, B3 intégrateurs, B4a relecteur accessibilité, B4b second directeur artistique, B5 corrections, B6 revue « œil neuf » en jouant (avec les extensions UI Design Review et Game UI Design), B7 passe finale.

## Passe de corrections « Projecteur » (B5)

Pouls de La Mèche sans changement de luminosité (anneau + scale 1,03), focus et armement de l'écran Boum, verdicts en `role="status"`, « lumières » sorties des cartes animées, `Sheet` qui rend le reste inerte, cibles de 48 px, débordements à 320 px, script `data-amb` dans le `<head>`. Côté direction artistique : gélatine du jeu dans le cône et le filet de la barre, un seul bouton ambre par écran, podium en projecteur (liste limitée aux rangs 4 et suivants), passage recentré, accueil allégé. `contrast.mjs` vérifie le bloc sombre `@media`, le focus du Boum et le halo ; `a11y.mjs` audite 35 écrans (Mèche en jeu, Boum, feuille, tampon, podium). Limite connue : le zéro barré vient d'Atkinson Hyperlegible Next, aucune option de la police ne l'enlève.
