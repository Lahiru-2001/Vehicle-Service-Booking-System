
export function validateStrongPassword(password) {
  if (typeof password !== "string") {
    return {
      valid: false,
      message: "Please enter a valid password.",
    };
  }

  const rules = [
    {
      test: password.length >= 8,
      message: "Password must contain at least 8 characters.",
    },
    {
      test: /[A-Z]/.test(password),
      message: "Password must contain an uppercase letter.",
    },
    {
      test: /[a-z]/.test(password),
      message: "Password must contain a lowercase letter.",
    },
    {
      test: /[0-9]/.test(password),
      message: "Password must contain a number.",
    },
    {
      test: /[^A-Za-z0-9]/.test(password),
      message: "Password must contain a special character.",
    },
  ];

  const failedRule = rules.find((rule) => !rule.test);

  if (failedRule) {
    return {
      valid: false,
      message: failedRule.message,
    };
  }

  return {
    valid: true,
    message: "Password is strong.",
  };
}
