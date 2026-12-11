/** The user fields that are safe to send to the browser. */
export const publicUser = ({ id, email, name, avatar, createdAt, lastLoginAt, passwordChangedAt }) => ({
  id,
  email,
  name,
  avatar: avatar ?? null,
  createdAt,
  lastLoginAt: lastLoginAt ?? null,
  passwordChangedAt: passwordChangedAt ?? null,
});
