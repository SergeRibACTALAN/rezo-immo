# Déploiement de Rezo-immo

Installé dans `/opt/rezo-immo` sur le serveur, publié sur https://app.actalan.com/rezo/ (test privé protégé par mot de passe).

| Élément | Emplacement |
|---|---|
| Code (clone du dépôt, branche `main`) | `/opt/rezo-immo/src` |
| Composition Docker | `/opt/rezo-immo/docker-compose.yml` (copie de `deploiement/docker-compose.yml`) |
| Secrets | `/opt/rezo-immo/.env` (chmod 600) |
| Base PostgreSQL | conteneur `rezo-immo-db`, données dans `/opt/rezo-immo/pgdata` |
| Application | conteneur `rezo-immo`, écoute sur 127.0.0.1:8097 |
| Accès nginx | bloc `location /rezo/` du site app.actalan.com (voir `nginx-rezo.conf`), mots de passe d'accès dans `/etc/nginx/rezo.htpasswd` |

## Mettre à jour

```bash
cd /opt/rezo-immo/src && git pull --ff-only origin main
cd /opt/rezo-immo && docker compose up -d --build app
```

Les migrations de la base s'appliquent au démarrage du conteneur.

## Créer un administrateur

```bash
docker exec -e MOT_DE_PASSE='…' rezo-immo node dist/scripts/creer-admin.js email prénom nom
```

## Arrêter

```bash
cd /opt/rezo-immo && docker compose down
```

## Ouvrir au public (après l'avis de l'avocat)

Retirer les deux lignes `auth_basic` du bloc nginx, puis `nginx -t && systemctl reload nginx`.
Renseigner `SMTP_URL` et `MAIL_FROM` dans `.env` pour que les e-mails partent, puis `docker compose up -d app`.
