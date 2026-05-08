# T8 — Sistema Avançat de Rols i Permisos amb Auditoria

API REST construïda amb **Node.js + Express + MongoDB (Mongoose)** que implementa **RBAC granular**, **delegació de rols** i **auditoria completa** de totes les accions sensibles.

---

## Taula de continguts

1. Característiques
2. Arquitectura del sistema RBAC
3. Diagrama de relacions entre models
4. Estructura del projecte
5. Setup
6. Variables d'entorn
7. Rols i permisos per defecte
8. Endpoints
9. Exemples d'ús
10. Casos d'error documentats
11. Decisions tècniques
12. Seguretat

---

## 1. Característiques

- Autenticació JWT (Bearer token).
- Model RBAC complet: **Usuari → Rol(s) → Permís(os)**.
- Permisos granulars amb format `categoria:accio` (ex: `tasks:delete`).
- Un usuari pot tenir múltiples rols. Els seus permisos efectius són la **unió** dels permisos dels seus rols.
- Rols i permisos del **sistema** protegits (no es poden eliminar ni renombrar).
- **Middleware `checkPermission`** reutilitzable.
- **Auditoria automàtica** via middleware (registra IP, User-Agent, canvis, status).
- Endpoints d'estadístiques d'auditoria (top accions, top usuaris, errors recents).
- Validació amb `express-validator`.
- Capçaleres de seguretat (helmet), CORS i rate limiting (global + login).

---

## 2. Arquitectura del sistema RBAC

```
┌─────────┐   1..N   ┌──────┐   N..N   ┌────────────┐
│  User   │─────────▶│ Role │─────────▶│ Permission │
└─────────┘          └──────┘          └────────────┘
     │                                        ▲
     │                                        │
     └────── permís efectiu = unió(roles) ────┘
```

- **`User.roles`** → array d'`ObjectId` cap a `Role`.
- **`Role.permissions`** → array d'`ObjectId` cap a `Permission`.
- Les comprovacions es fan via `User.hasPermission('tasks:delete')` o, més habitualment, via el middleware `checkPermission('tasks:delete')` aplicat a la ruta.

### Auditoria

Cada operació rellevant escriu un document a la col·lecció `auditlogs`:

```
{ userId, userName, action, resource, resourceType,
  status, changes, errorMessage, ipAddress, userAgent, timestamp }
```

El middleware `auditMiddleware(action, resourceType)` registra automàticament la petició quan s'envia la resposta (event `res.on('finish')`). El controlador pot exposar el "diff" omplint `res.locals.auditChanges`.

---

## 3. Diagrama de relacions entre models

```
User                       Role                       Permission
─────                      ─────                      ───────────
_id                        _id                        _id
name                       name (unique)              name (unique, "cat:acc")
email (unique)             description                description
password (hashed)          permissions [ref] ────────▶_id
role  (legacy: admin|user) isSystemRole               category
roles [ref] ──────────────▶_id                        isSystemPermission
isActive                   timestamps                 timestamps
timestamps

AuditLog
─────────
_id, userId (ref User), userName,
action, resource, resourceType,
status (success|error), changes (mixed),
errorMessage, ipAddress, userAgent, timestamp
```

---

## 4. Estructura del projecte

```
task-manager-api/
├── server.js                # Punt d'entrada (connecta Mongo + seeds + listen)
├── app.js                   # Configuració d'Express i muntatge de rutes
├── package.json
├── .env.example
├── models/
│   ├── User.js
│   ├── Task.js
│   ├── Role.js
│   ├── Permission.js
│   └── AuditLog.js
├── controllers/
│   ├── authController.js
│   ├── taskController.js
│   ├── permissionController.js
│   ├── roleController.js
│   ├── auditController.js
│   └── adminController.js
├── middleware/
│   ├── auth.js              # Verificació JWT + carrega rols/permisos
│   ├── checkPermission.js   # Verificació de permís + log d'accés denegat
│   ├── auditMiddleware.js   # Registre automàtic d'accions
│   ├── roleCheck.js         # Compatibilitat amb rol simple "admin"/"user"
│   ├── errorHandler.js      # Resposta JSON consistent
│   ├── validate.js          # Helper per express-validator
│   └── validators/
│       ├── authValidators.js
│       ├── taskValidators.js
│       ├── permissionValidators.js
│       └── roleValidators.js
├── routes/
│   ├── authRoutes.js
│   ├── taskRoutes.js
│   ├── permissionRoutes.js
│   ├── roleRoutes.js
│   ├── auditRoutes.js
│   └── adminRoutes.js
└── utils/
    ├── asyncHandler.js
    ├── errorResponse.js
    ├── seedPermissions.js
    ├── seedRoles.js
    └── seedAdmin.js         # (opcional) crea un admin inicial
```

---

## 5. Setup

```bash
# 1. Instal·lar dependències
npm install

# 2. Copiar la configuració
cp .env.example .env
#    (editar valors, sobretot JWT_SECRET i MONGO_URI)

# 3. Arrencar MongoDB local (si no està engegat)

# 4. Arrencar el servidor
npm run dev      # nodemon
#  o
npm start

# 5. (Opcional) Crear un admin inicial
node utils/seedAdmin.js
```

En arrencar, `server.js` executa **automàticament** els seeds de permisos i de rols del sistema. És **idempotent**: re-executar-lo no duplica res, només sincronitza permisos del sistema amb els rols del sistema.

---

## 6. Variables d'entorn

| Variable | Descripció | Defecte |
|---|---|---|
| `PORT` | Port HTTP | `3000` |
| `NODE_ENV` | Entorn | `development` |
| `MONGO_URI` | URI de MongoDB | `mongodb://127.0.0.1:27017/task-manager-t8` |
| `JWT_SECRET` | Secret per signar JWT | (obligatori) |
| `JWT_EXPIRE` | Caducitat del JWT | `7d` |
| `BCRYPT_SALT_ROUNDS` | Rondes per al hash | `10` |
| `RATE_LIMIT_WINDOW_MS` | Finestra de rate limit | `900000` (15min) |
| `RATE_LIMIT_MAX` | Peticions per finestra | `100` |
| `AUDIT_ENABLED` | Activar/desactivar auditoria | `true` |

---

## 7. Rols i permisos per defecte

### Permisos del sistema (`isSystemPermission: true`, no esborrables)

| Categoria | Permís | Descripció |
|---|---|---|
| tasks | `tasks:create` | Crear tasques |
| tasks | `tasks:read` | Veure tasques |
| tasks | `tasks:update` | Editar tasques |
| tasks | `tasks:delete` | Eliminar tasques |
| tasks | `tasks:manage` | Gestionar totes les tasques (admin) |
| users | `users:read` | Veure usuaris |
| users | `users:manage` | Gestionar usuaris (assignar rols) |
| roles | `roles:read` | Veure rols |
| roles | `roles:manage` | Crear/editar/eliminar rols |
| permissions | `permissions:read` | Veure permisos |
| permissions | `permissions:manage` | Crear/editar/eliminar permisos |
| audit | `audit:read` | Consultar registres d'auditoria |
| reports | `reports:view` | Veure informes |
| reports | `reports:export` | Exportar informes |

### Rols del sistema

| Rol | Sistema? | Permisos |
|---|---|---|
| `admin` | sí | **Tots** |
| `user` | sí | `tasks:create`, `tasks:read`, `tasks:update`, `tasks:delete` |
| `viewer` | no | `tasks:read` |
| `editor` | no | `tasks:create`, `tasks:read`, `tasks:update`, `tasks:delete` |

Els rols marcats com a "sistema" no es poden eliminar ni renombrar. En registrar un usuari nou se li assigna automàticament el rol `user`.

---

## 8. Endpoints

### Autenticació `/api/auth`
| Mètode | Ruta | Auth | Permís |
|---|---|---|---|
| POST | `/register` | – | – |
| POST | `/login` | – | – |
| GET | `/me` | sí | – |
| POST | `/check-permission` | sí | – |

### Tasques `/api/tasks`
| Mètode | Ruta | Permís |
|---|---|---|
| GET | `/` | `tasks:read` |
| POST | `/` | `tasks:create` |
| GET | `/:id` | `tasks:read` |
| PUT | `/:id` | `tasks:update` |
| DELETE | `/:id` | `tasks:delete` |

### Permisos `/api/admin/permissions`
| Mètode | Ruta | Permís |
|---|---|---|
| POST | `/` | `permissions:manage` |
| GET | `/` | `permissions:read` |
| GET | `/categories` | `permissions:read` |
| GET | `/:id` | `permissions:read` |
| PUT | `/:id` | `permissions:manage` |
| DELETE | `/:id` | `permissions:manage` |

### Rols `/api/admin/roles`
| Mètode | Ruta | Permís |
|---|---|---|
| POST | `/` | `roles:manage` |
| GET | `/` | `roles:read` |
| GET | `/:id` | `roles:read` |
| PUT | `/:id` | `roles:manage` |
| DELETE | `/:id` | `roles:manage` |
| POST | `/:id/permissions` | `roles:manage` |
| DELETE | `/:id/permissions/:permissionId` | `roles:manage` |

### Usuaris `/api/admin/users`
| Mètode | Ruta | Permís |
|---|---|---|
| GET | `/` | `users:read` |
| POST | `/:userId/roles` | `users:manage` |
| DELETE | `/:userId/roles/:roleId` | `users:manage` |
| GET | `/:userId/permissions` | `users:read` |

### Auditoria `/api/admin/audit-logs`
| Mètode | Ruta | Permís |
|---|---|---|
| GET | `/` | `audit:read` |
| GET | `/stats` | `audit:read` |
| GET | `/user/:userId` | `audit:read` |
| GET | `/:id` | `audit:read` |

### Salut
- `GET /api/health` → `{ success, service, version, timestamp }`

---

## 9. Exemples d'ús

### Registre + login

```http
POST /api/auth/register
Content-Type: application/json

{ "name": "Joan", "email": "joan@x.com", "password": "secret123" }
```

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "joan@x.com", "password": "secret123" }
```

La resposta del login inclou `token`, `roles` i `permissions` efectius.

### Crear un permís

```http
POST /api/admin/permissions
Authorization: Bearer <token-admin>

{ "name": "reports:export", "description": "Exportar informes", "category": "reports" }
```

### Crear un rol amb permisos

```http
POST /api/admin/roles
Authorization: Bearer <token-admin>

{
  "name": "moderator",
  "description": "Moderador",
  "permissions": ["<id-permís-1>", "<id-permís-2>"]
}
```

### Assignar un rol a un usuari

```http
POST /api/admin/users/<userId>/roles
Authorization: Bearer <token-admin>

{ "roleId": "<roleId>" }
```

### Verificar un permís

```http
POST /api/auth/check-permission
Authorization: Bearer <token>

{ "permission": "tasks:delete" }
```

### Filtrar logs d'auditoria

```
GET /api/admin/audit-logs?action=tasks:update&page=1&limit=20
GET /api/admin/audit-logs?userId=<id>&startDate=2026-01-01&endDate=2026-12-31
```

---

## 10. Casos d'error documentats

| Cas | Codi | Missatge |
|---|---|---|
| Crear permís duplicat | 400 | `Ja existeix un permís amb aquest nom` |
| Crear rol amb permís inexistent | 400 | `Un o més permisos no existeixen` |
| Eliminar rol del sistema | 403 | `No es pot eliminar un rol del sistema` |
| Renombrar rol del sistema | 403 | `No es pot renombrar un rol del sistema` |
| Assignar rol inexistent | 404 | `El rol no existeix` |
| Treure l'únic rol d'un usuari | 400 | `Un usuari ha de tenir almenys un rol` |
| Token absent / invàlid | 401 | `No autoritzat: cal token` / `Token invàlid o caducat` |
| Sense permís | 403 | `No tens permís per fer aquesta acció` (+ `permission`) |
| Verificar permís inexistent | 400 | `El permís especificat no existeix` |

Cada accés denegat queda registrat a `auditlogs` amb `status: 'error'` i `errorMessage: 'Permission denied'`.

---

## 11. Decisions tècniques

- **Camp `role` legacy a User.** Es manté per compatibilitat enrere amb les rutes que usaven `roleCheck('admin')`. Internament, els admins legacy (`role === 'admin'`) salten qualsevol comprovació de permís — equival a tenir tots els permisos. Això evita haver de reescriure tot un cop, i facilita la migració.
- **`auditMiddleware` basat en `res.on('finish')`** en lloc de fer monkey-patching de `res.json`. És més robust: només requereix que el controlador opcionalment ompli `res.locals.auditChanges` i `res.locals.auditResource` per als diffs.
- **Permisos populats al middleware `auth`.** Es fa una sola lectura `populate('roles.permissions')` per petició. Així `checkPermission` no toca la BBDD; itera sobre dades en memòria.
- **Seed idempotent.** A cada arrencada s'asseguren els permisos i rols del sistema. Re-arrencar mai duplica.
- **Rate limit estricte a `/api/auth/login`** (10 intents / 15 min) per dificultar la força bruta.
- **No retornar el camp `password`** mai (`select: false` + transform a `toJSON`).

---

## 12. Seguretat

- Contrasenyes hash amb bcrypt (10 rondes per defecte).
- JWT signat amb `JWT_SECRET`. Token inclòs com a `Authorization: Bearer <token>`.
- Helmet aplica capçaleres segures (CSP, X-Frame-Options, etc.).
- CORS i rate limit globals + estricte a login.
- Validació d'entrada a totes les rutes amb `express-validator`.
- Auditoria de **totes** les accions sensibles, incloent **intents fallits**.
- Rols i permisos del sistema **immutables** (esborrar/renombrar bloquejat al controlador).
- Quan s'elimina un rol no-sistema, els seus usuaris són **reassignats al rol `user`** automàticament per garantir que mai quedin sense rol.

---

## Llicència

ISC
