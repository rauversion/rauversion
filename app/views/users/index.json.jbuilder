json.collection do
  json.partial! "users/directory", artists: @artists
end

json.metadata do
  json.partial! "shared/pagination_metadata", locals: { collection: @artists }
end
