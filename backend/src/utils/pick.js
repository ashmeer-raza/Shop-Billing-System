// Only copy fields the caller is allowed to edit into the database.
module.exports = (source, allowedFields) =>
  Object.fromEntries(
    allowedFields
      .filter((field) => source[field] !== undefined)
      .map((field) => [field, source[field]]),
  );
