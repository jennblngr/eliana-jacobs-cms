# Guide du dépôt

Ce fichier donne à un agent ce qu'il doit savoir avant de modifier le dépôt. Le `README.md` présente le projet ; pour les règles de travail, c'est ce fichier qui fait référence.

## Le projet

CMS headless du site de l'artiste Eliana Pliskin-Jacobs, **en production** sur `https://api.eliana-arts.com`. C'est le site d'une cliente : elle saisit elle-même son contenu dans l'administration de Strapi, et le site `https://eliana-arts.com` (dépôt `eliana-jacobs-front`) le lit en direct. Une erreur ici casse le site public ou fait perdre du contenu que personne d'autre ne peut ressaisir.

- Strapi 5, Node 24 (`.nvmrc`, même version que sur le serveur), PostgreSQL 15. JavaScript en CommonJS, sans TypeScript.
- Plugins : GraphQL (seule API utilisée par le front, `config/plugins.js`, au format de réponse natif de Strapi 5, sans `v4CompatibilityMode`), Users & Permissions ; l'i18n fait partie du cœur de Strapi 5. Médias stockés sur Cloudinary (`@strapi/provider-upload-cloudinary`).
- GraphQL renvoie au plus 100 éléments par liste, composants répétables compris (`defaultLimit` et `maxLimit`). Le front ne pagine pas les médias d'un projet (jusqu'à 86 aujourd'hui) : ne pas baisser ces limites, et les relever avant qu'un projet n'approche 100 médias.
- `config/` contient la configuration par défaut, `config/env/production/` ses surcharges quand `NODE_ENV=production`. Une modification de configuration doit en général être faite aux deux endroits, ou seulement dans `production/` si elle ne concerne que la production.

Organisation de `src/` :

- `api/<type>/` : un type de contenu par dossier (`about` en single type ; `article`, `category`, `project`, `type` en collections), avec `content-types/<type>/schema.json` et les contrôleurs, routes et services générés par Strapi (non personnalisés).
- `components/` : composants partagés (`address`, `image`, `link`, `practice`, `schedule`, `social-network`).
- `admin/` : fichiers `*.example.js` de Strapi, inactifs. `index.js` : hooks `register` et `bootstrap`, vides.

Autres points à connaître :

- Langues : README et `CLAUDE.md` en français ; code, commentaires, commits, titres et descriptions de PR en anglais.
- Secrets : jamais dans le dépôt, qui est **public**. Seul `.env.example` est versionné, sans valeur réelle ; les valeurs de production sont dans le `.env` du serveur. Les valeurs de la CI sont factices et écrites en clair dans le workflow : ne jamais y mettre une vraie valeur.
- Ce qui n'est **pas** dans le code : le contenu, les comptes d'administration et les **permissions des rôles** (ce que le rôle `Public` peut lire en GraphQL) sont dans la base de données. Un nouveau type de contenu n'est pas lisible par le front tant que la permission n'a pas été donnée dans l'administration de production.

## Commandes

| Commande          | Rôle                                                                  |
| ----------------- | --------------------------------------------------------------------- |
| `npm ci`          | Installer exactement ce que fixe `package-lock.json`                  |
| `npm run develop` | Strapi en local avec rechargement (`.env` et PostgreSQL requis)       |
| `npm run build`   | Build de l'interface d'administration                                 |
| `npm run start`   | Strapi sans rechargement, comme en production (après `npm run build`) |

Il n'y a ni script de lint ni tests (voir « Lint et formatage »).

## Modifier le modèle de contenu

- Les `schema.json` (types de contenu et composants) se modifient de préférence avec le Content-Type Builder de `npm run develop`, qui écrit les fichiers ; une modification à la main doit produire le même JSON. En production (`npm run start`), le Content-Type Builder est désactivé : le modèle ne change que par le code.
- Au démarrage, Strapi aligne la base sur les schémas. **Renommer ou supprimer un champ, un composant ou un type supprime les données correspondantes en production**, sans retour possible : Strapi ne renomme pas, il supprime puis recrée. Avant un tel changement, le signaler à la personne, prévoir la reprise des données et une sauvegarde de la base.
- Changer un type de champ, rendre un champ obligatoire ou unique peut aussi échouer ou perdre des données sur le contenu existant.
- Les relations entre `category` et `project`, et entre `category` et `type`, sont enregistrées côté `project` et `type` (`inversedBy`) ; `category` n'en est que le reflet (`mappedBy`). Ne jamais inverser ces rôles, même si un avertissement de Strapi le suggère : les liens existants seraient perdus.
- Brouillons (types `article` et `project`) : depuis Strapi 5, chaque entrée existe en version brouillon et, si elle est publiée, en version publiée, deux lignes distinctes en base. Le front ne lit que les versions publiées.
- Tout changement visible en GraphQL (nom de type, de champ, relation) peut casser le front : chercher les requêtes concernées dans `eliana-jacobs-front/src/requests` et prévoir la PR du front qui va avec, à fusionner et déployer dans le bon ordre.

## Vérifier un changement

- Avant d'ouvrir une PR : `npm run build`, puis `npm run develop` (ou `npm run start`) et vérifier que Strapi démarre sans erreur.
- Checks d'une PR : `PR title` (format du titre, voir plus bas) et `Build and boot` (workflow `CI`, `.github/workflows/ci.yml`) : build de l'administration, démarrage avec la configuration de production sur un PostgreSQL 15 vide, `/_health` puis une requête GraphQL minimale.
- Ces checks prouvent seulement que Strapi se construit et démarre **sur une base vide**. Ils ne disent rien des données existantes ni de ce que reçoit le front :
  - changement de schéma : le tester sur une base locale qui contient du contenu, et vérifier dans l'administration que les entrées existantes sont intactes ;
  - changement visible en GraphQL : lancer les requêtes du front contre le Strapi local (playground sur `/graphql`), et si possible le front lui-même avec `VITE_API_URL` pointant sur `http://localhost:1337` ;
  - changement de dépendances ou de configuration : vérifier aussi l'envoi d'un média, qui passe par Cloudinary.
- En local, ne jamais utiliser les identifiants Cloudinary de production pour tester un envoi ou une suppression de média : l'opération toucherait les médias du site sans l'accord de la personne. La base de production n'est pas joignable depuis l'extérieur du serveur.
- Dire dans la description de la PR ce qui a été vérifié et ce qui ne l'a pas été.

## Déploiement

- **Chaque fusion sur `main` est déployée en production** : le job `Deploy to the VPS` du workflow `CI` (`.github/workflows/ci.yml`) relance les checks, se connecte en SSH au VPS avec une clé limitée à une seule commande, puis vérifie que l'API publique renvoie du contenu. Une PR qui change le schéma, les dépendances ou la configuration part donc en production dès sa fusion : la tester comme décrit plus haut **avant** de fusionner.
- Cette commande est le script `strapi-update`, installé sur le serveur. Il sauvegarde la base, récupère `main`, fait `npm ci` et le build avec le Node du service, redémarre Strapi et vérifie que l'API (REST et GraphQL) renvoie du contenu ; sinon, il remet la version précédente du code et le job échoue. Il refuse une version dont `.nvmrc` demande une autre version majeure de Node que celle du service : changer de version de Node passe d'abord par le serveur.
- Ce retour en arrière ne concerne que le code, pas la base. Quand Strapi migre la base au démarrage (mise à jour majeure, ou certaines mineures), l'ancienne version ne sait plus forcément la lire : en cas d'échec, il faut alors restaurer la sauvegarde que le script vient de faire dans `/var/backups/strapi` (voir la fiche du serveur). Une telle mise à jour se déploie donc avec quelqu'un qui surveille, jamais en passant.
- `deploy/vps/` n'en garde qu'une **copie de référence** : modifier un fichier de ce dossier ne change rien sur le serveur. Une PR qui le modifie doit rappeler dans sa description la commande `sudo install …` à lancer sur le VPS après la fusion (voir l'en-tête du script).
- Secrets et variables GitHub : `SSH_PRIVATE_KEY` et `SSH_KNOWN_HOSTS` sont des secrets de l'environnement `production`, accessible seulement depuis `main` ; `DEPLOY_HOST` et `DEPLOY_USER` sont des variables du dépôt.
- Côté VPS, Strapi tourne comme service systemd sous un utilisateur dédié, derrière Apache, avec la base PostgreSQL locale. PM2 n'est plus utilisé.
- Le service lance `node server.js`, pas `strapi start` : ce fichier reprend ce que fait `strapi start` et doit suivre l'API de démarrage de Strapi (`createStrapi` depuis Strapi 5). La CI démarre Strapi de la même façon.
- Le même VPS sert le front. L'accès au serveur et son administration sont décrits dans le dépôt privé `jennblngr/infra-notes`, fiche `eliana-arts/server.md` (pas ici : ce dépôt est public). Le cloner à côté de celui-ci et lire la fiche avant toute opération sur le serveur ; s'il n'est pas accessible, le demander à la personne. Toute modification faite sur le serveur se reporte dans cette fiche.
- Sur le VPS, rester en lecture seule tant que rien n'est décidé, demander l'accord avant toute modification (en particulier redémarrage, mise à jour ou opération sur la base), et ne jamais faire coller de secret dans la conversation.
- Le jeton des workflows est en lecture seule par défaut : un workflow qui a besoin de plus le déclare dans `permissions`.

## Dépendances

- Les versions sont **fixées exactement** dans `package.json` (pas de `^` ni de `~`) et correspondent à ce qui tourne sur le serveur : installer avec `npm install --save-exact`. Le gestionnaire de paquets est npm (pas de `yarn.lock`).
- `react`, `react-dom`, `react-router-dom` et `styled-components` sont des dépendances directes : l'administration de Strapi les exige. Ils suivent les versions que demande `@strapi/strapi`, pas les dernières.
- Il n'y a pas de Dependabot : les mises à jour se font à la main, une PR par sujet.
- Les paquets `@strapi/*` vont toujours ensemble, à la même version exacte. Mise à jour de Strapi : lire les notes de version et les guides de migration de chaque version intermédiaire, vérifier la compatibilité avec la version de Node (`engines`, `.nvmrc`, serveur et CI), puis vérifier le démarrage sur une base qui contient du contenu, comme décrit plus haut. Vérifier avec `npm ls <paquet>` qu'une seule version est installée.
- `package-lock.json` ne se modifie jamais à la main. Après un conflit ou une fusion, le régénérer avec `npm install`, puis vérifier qu'un second `npm install --package-lock-only` ne le modifie plus.

## Commits et pull requests

Les PR sont fusionnées avec un **commit de fusion** qui prend le **titre de la PR**. L'historique de `main` se lit donc ainsi : un commit de fusion qui nomme la PR, suivi de ses commits de développement.

```
feature(project): add a video link to projects          ← commit de fusion = titre de la PR
feature(project): add an optional videoUrl field
chore(graphql): raise the default limit of repeatable components
```

### Format commun

Titres de PR et messages de commit suivent le même format, en anglais :

```
type(scope): description
```

- `type` : l'un des six suivants, écrit tel quel (pas `feat`, `fix`, `refacto`, `ci`…).
  - `feature` : nouvelle fonctionnalité ou évolution visible du contenu ou de l'administration.
  - `bugfix` : correction d'un comportement incorrect.
  - `refactoring` : réorganisation du code sans changement de comportement.
  - `test` : ajout ou modification de tests uniquement.
  - `docs` : documentation uniquement (README, `CLAUDE.md`, commentaires).
  - `chore` : tout le reste (CI, dépendances, configuration, outillage).
- `scope` : la partie du CMS concernée, en minuscules avec tirets. Partir des types de contenu et des briques de Strapi : `about`, `article`, `category`, `project`, `type`, `components`, `graphql`, `upload`, `admin`, `database`, `config`, `ci`, `deps`. La liste n'est pas fermée : regarder l'historique (`git log --format=%s`) avant d'en créer un nouveau. Omettre le scope seulement pour un changement vraiment transversal.
- `description` : à l'impératif, sans majuscule initiale ni point final, 72 caractères maximum pour la ligne entière.

Les anciens commits (`feat:`, `refacto:`, gitmojis…) précèdent ces règles : ne pas les prendre comme modèle.

### Titre de la PR

Il décrit le **résultat d'ensemble**, du point de vue de la cliente qui gère son contenu (ou du site qui le lit) : ce que la PR apporte ou corrige, pas comment.

Son format est vérifié automatiquement par le check `PR title` (`.github/workflows/pr-title.yml`, script `.github/scripts/check-pr-title.mjs`, identique à celui du front) : une PR dont le titre ne respecte pas le format commun est signalée en échec jusqu'à ce qu'il soit corrigé.

### Commits de développement

Chacun décrit **son étape précise**, plus concrète que le titre de la PR. Un commit ne porte jamais le même titre que sa PR, pour ne pas créer de doublon avec le commit de fusion.

- PR à plusieurs commits : un commit par étape cohérente, chacun avec son propre titre.
- PR à un seul commit : le commit décrit le changement technique, la PR décrit l'effet visible.

  ```
  PR     : bugfix(project): projects with many medias are cut off on the site
  commit : chore(graphql): raise amountLimit to return every project media
  ```

- Pas de commits fourre-tout (`wip`, `fix typo`, `address review`). Avant le premier push, intégrer les retouches au commit concerné. Après le push, ne pas réécrire l'historique : ajouter un commit au titre descriptif.

### Contenu d'une PR

- Une PR = un sujet. Un changement sans rapport va dans une autre PR.
- Description en anglais, courte : le problème ou le besoin, ce qui change, comment ça a été vérifié. Signaler explicitement tout changement de schéma qui touche des données existantes, toute permission à donner dans l'administration et toute PR du front liée.
- Chaque nouvelle PR part d'une branche à jour avec `main`. Ne pas réutiliser une branche déjà fusionnée sans la repartir de `main`.

## Lint et formatage

- `.editorconfig` fixe la mise en forme : 2 espaces, fins de ligne LF, retour à la ligne final. Le style du code suit `.eslintrc` : guillemets simples, points-virgules.
- ESLint n'est pas installé dans le projet (`.eslintrc` vient du modèle Strapi et référence `babel-eslint`, absent) et il n'y a ni Prettier ni check de style en CI. Respecter le style des fichiers existants.
- Ne jamais mélanger un reformatage massif avec un changement de code : le reformatage va dans un commit à part, qui ne contient rien d'autre, et son hash est ajouté à `.git-blame-ignore-revs` dans le commit suivant.
