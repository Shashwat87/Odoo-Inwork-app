export const appPageRoute = {
    login: "/login",
    home: "/home",
    settings: "/settings",
    details: (id: string | number) => `/details/${id}`,
    detailsPath: "/details/:id",
};
