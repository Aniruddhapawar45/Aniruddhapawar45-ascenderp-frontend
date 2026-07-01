# AscendERP — Frontend

A React frontend for the AscendERP Spring Boot backend: dashboard, customers,
employees, inventory, and sales, with role-aware screens (Admin vs User).

## Setup

```bash
npm install
cp .env.example .env   # edit if your backend isn't on localhost:8080
npm run dev
```

Then open the printed local URL (usually `http://localhost:5173`).

Your Spring Boot backend must be running (`mvn spring-boot:run` from the
`ascenderp` project) before you sign in.

## ⚠️ One backend bug you should fix first

`AuthController.register()` encodes the password with BCrypt **and then**
calls `userService.registerUser(user)`, which encodes it with BCrypt
**again**. The result is a double-hashed password, so anyone who signs up
through `POST /auth/register` (i.e. through this app's "Create account"
page) will never be able to log in afterwards — `encoder.matches()` in
`login()` will always fail for them.

Fix: in `AuthController.java`, delete this line from `register()`:

```java
user.setPassword(encoder.encode(user.getPassword())); // delete this — UserService already encodes it
```

`UserService.registerUser()` already does the encoding, so `AuthController`
doesn't need to do it too. Accounts created through `/users/register`
(the admin-only "Add user" screen in this app) are unaffected — that path
only encodes once and works correctly today.

## Other backend quirks this frontend works around

- **`POST /auth/login` doesn't return JSON.** On success it returns the raw
  JWT as plain text; on failure it returns the plain text `"Invalid
  Credentials"` — with an HTTP 200 either way. The Login page checks the
  response body directly instead of relying on the status code.
- **There's no "who am I" endpoint and the JWT doesn't carry the role.**
  After login, the app calls `GET /users` (Admin-only) as a way to detect
  whether the signed-in user is an Admin: if it succeeds, role = Admin; if
  it 403s, role = User. It works, but a real `/auth/me` endpoint that
  returns `{ username, role }` would be more reliable and faster. Worth
  adding if you have time before submitting.
- **Both "not logged in" and "wrong role" return 403**, since there's no
  custom `AuthenticationEntryPoint` configured. The app tells these apart
  client-side by checking if the stored token is missing/expired: if so,
  it signs the user out; otherwise it shows an "you don't have permission"
  toast without logging them out.
- **Sales need a nested customer object.** Because `Sale.customer` is a
  `@ManyToOne`, creating/updating a sale sends `{ "customer": { "id": 3 } }`
  rather than a flat `customerId` field.
- **The Users page can only list and create accounts.** `UserController`
  has no PUT/DELETE for users, so there's no way to edit a role or remove
  an account from the UI yet.

## Project structure

```
src/
  api/          one file per backend resource (axios calls)
  context/      AuthContext (JWT + role) and ToastContext (notifications)
  components/   Sidebar, Layout, Modal, ConfirmDialog, route guards, etc.
  pages/        Login, Register, Dashboard, Customers, Employees,
                Inventory, Sales, Users
```

## Notes

- The JWT is stored in `localStorage` for simplicity, which is normal for a
  student/internship project. For production you'd want an httpOnly cookie
  instead, to reduce XSS exposure.
- Tokens expire after 1 hour (set in `JwtUtil`). The app detects expiry and
  signs the user out automatically rather than showing confusing 403s.
