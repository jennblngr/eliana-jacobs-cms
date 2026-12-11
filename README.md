# Eliana Jacobs (CMS)

CMS headless du site de l'artiste Eliana Pliskin-Jacobs, [eliana-arts.com](https://eliana-arts.com). Ce Strapi contient tout le contenu du site (présentation de l'artiste, projets, catégories, actualités, réseaux sociaux) et le sert en GraphQL au [front Vue](https://github.com/jennblngr/eliana-jacobs-front) depuis `api.eliana-arts.com`.

Projet client, réalisé en tant que développeuse full-stack et DevOps : site Vue, CMS Strapi, serveur et déploiement continu. Le site est en production et l'artiste en gère elle-même le contenu depuis l'interface d'administration de Strapi.

## Points techniques

- **Modèle de contenu** : types de contenu et composants définis dans le code (`schema.json`), donc versionnés et relus en PR comme le reste.
- **API GraphQL** : le front lit tout en GraphQL (plugin `@strapi/plugin-graphql`), avec des limites de profondeur et de taille de réponse.
- **Médias sur Cloudinary** : les images et vidéos envoyées depuis l'administration sont stockées et servies par Cloudinary, pas par le serveur.
- **Intégration continue** : chaque PR installe les dépendances, construit l'interface d'administration, démarre Strapi avec la configuration de production sur une base PostgreSQL vide et interroge l'API GraphQL. Le job n'utilise que des valeurs factices : aucun secret n'est nécessaire.
- **Déploiement continu** : chaque fusion sur `main` est déployée sur le serveur par un script qui sauvegarde d'abord la base et remet la version précédente si l'API ne répond plus. La clé de déploiement ne peut lancer que ce script.
- **Hébergement** : VPS avec Apache en proxy inverse, Strapi lancé par un service systemd sous un utilisateur dédié, base PostgreSQL locale.

## Stack

Strapi 4 (Node 18), PostgreSQL 15, plugins GraphQL, i18n et Users & Permissions, fournisseur d'upload Cloudinary. GitHub Actions pour la CI/CD.

## Modèle de contenu

| Type       | Nature     | Contenu                                                                              |
| ---------- | ---------- | ------------------------------------------------------------------------------------ |
| `about`    | single     | Page « à propos » : titre, réseaux sociaux, lien vers le CV, pratiques               |
| `article`  | collection | Actualités : texte, date, lieu, lien d'inscription, image                            |
| `category` | collection | Catégories de projets : ordre, thème clair ou sombre, mise en page par défaut, types |
| `type`     | collection | Types de projets (filtres), rattachés à des catégories, avec image et mise en page   |
| `project`  | collection | Projets : médias, texte, lien, date, type et catégories                              |

Les composants réutilisés par ces types (adresse, image, lien d'inscription, pratique, horaires, réseau social) sont dans `src/components/`.

## Arborescence

```
src/
  api/          un dossier par type de contenu (schéma, contrôleur, routes, service)
  components/   composants Strapi partagés entre les types de contenu
  admin/        exemples de personnalisation de l'interface d'administration
config/         configuration Strapi (serveur, base, plugins, middlewares)
  env/production/   surcharges appliquées quand NODE_ENV=production
public/         fichiers servis tels quels (robots.txt, uploads locaux)
deploy/vps/     copie de référence du script de déploiement installé sur le serveur
.github/        workflow CI et vérification du titre des PR
```

## Démarrage en local

1. Utiliser Node 18 : `nvm use` (version fixée dans `.nvmrc`, la même que sur le serveur).
2. Disposer d'un PostgreSQL local, avec une base et un utilisateur pour Strapi.
3. Copier `.env.example` en `.env` et remplir les valeurs (voir ci-dessous).
4. Installer les dépendances : `npm ci`
5. Lancer Strapi : `npm run develop`, puis ouvrir `http://localhost:1337/admin` pour créer un compte administrateur local.

| Variable                                                 | Rôle                                                              |
| -------------------------------------------------------- | ----------------------------------------------------------------- |
| `HOST`, `PORT`                                           | Adresse et port d'écoute (par défaut `127.0.0.1:1337`)            |
| `PUBLIC_URL`                                             | URL publique de l'API (par défaut celle de production)            |
| `IS_PROXIED`                                             | `true` derrière un proxy inverse (production), `false` en local   |
| `APP_KEYS`                                               | Clés de session, séparées par des virgules                        |
| `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `JWT_SECRET`       | Secrets des jetons d'API, de l'administration et des utilisateurs |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`        | Connexion PostgreSQL                                              |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_SSL` | Identifiants PostgreSQL et SSL (désactivé par défaut)             |
| `CLOUDINARY_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET` | Compte Cloudinary qui reçoit les médias                           |

En local, toutes ces valeurs doivent être propres à la machine. Avec les identifiants Cloudinary de production, un média ajouté ou supprimé en local l'est aussi sur le compte de production.

## Commandes

| Commande          | Rôle                                                                               |
| ----------------- | ---------------------------------------------------------------------------------- |
| `npm run develop` | Strapi avec rechargement automatique ; seul mode où l'on peut modifier les schémas |
| `npm run build`   | Build de l'interface d'administration                                              |
| `npm run start`   | Strapi sans rechargement, comme en production (après `npm run build`)              |

## Déploiement

Le workflow `.github/workflows/ci.yml` s'exécute sur chaque PR et chaque push sur `main` :

1. **Build and boot** : installation, build de l'administration, démarrage de Strapi sur un PostgreSQL 15 vide, puis vérification de `/_health` et de l'endpoint GraphQL. Si une étape échoue, rien n'est déployé.
2. **Deploy to the VPS** (sur `main` uniquement) : connexion SSH au serveur, qui lance le script `strapi-update` (sauvegarde de la base, récupération de `main`, `npm ci`, build de l'administration, redémarrage, vérification de l'API, retour à la version précédente en cas d'échec), puis vérification que l'API publique renvoie du contenu.

Une fusion sur `main` part donc en production : un changement de schéma se teste sur une base qui contient du contenu **avant** de fusionner (voir [`CLAUDE.md`](CLAUDE.md)).

Les conventions de développement (format des commits et des PR, gestion des dépendances, vérifications) sont décrites dans [`CLAUDE.md`](CLAUDE.md).

## Droits

Le code est visible à titre de démonstration. Les contenus, logos et visuels appartiennent à Eliana Pliskin-Jacobs et ne sont pas réutilisables.
