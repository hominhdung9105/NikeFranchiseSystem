const ROLE_DASHBOARD_ROUTE_MAP = {
  admin: "/admin/dashboard",
  franchisee: "/franchisee/dashboard",
  consultant: "/consultant/dashboard",
  inspector: "/inspector/dashboard",
  manager: "/manager/shift",
  staff: "/staff/shifts",
};

const normalizeRoleValue = (value) => String(value || "").trim().toLowerCase();

const toRoleList = (value) => {
  if (Array.isArray(value)) {
    return value.map(normalizeRoleValue).filter(Boolean);
  }

  const normalized = normalizeRoleValue(value);
  return normalized ? [normalized] : [];
};

export const getDashboardRouteFromRole = (role) => {
  const normalizedRoles = toRoleList(role);

  for (const normalizedRole of normalizedRoles) {
    if (ROLE_DASHBOARD_ROUTE_MAP[normalizedRole]) {
      return ROLE_DASHBOARD_ROUTE_MAP[normalizedRole];
    }
  }

  return "";
};

export const getDashboardRouteFromIdentity = (identity) => {
  const roleCandidates = [
    identity?.role,
    identity?.user?.role,
    identity?.user?.roles,
    identity?.user?.Role,
    identity?.user?.Roles,
  ];

  for (const candidate of roleCandidates) {
    const route = getDashboardRouteFromRole(candidate);
    if (route) {
      return route;
    }
  }

  return "";
};
