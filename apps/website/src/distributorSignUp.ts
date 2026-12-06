const portal = import.meta.env.DEV ? "http://localhost:5173" : "https://distributors.foodsfromcharis.com";

export const portalRegister = `${portal}/register`;

export const portalSignIn = `${portal}/sign-in`;

export const showFooterSignIn = false;
