FactoryBot.define do
  factory :track do
    tenant { Current.tenant || association(:tenant) }
    association :user
    sequence(:title) { |n| "title-#{n}" }
    private { false }
    editorial_status { "legacy" }
    rights_status { "unverified" }
    caption { "MyString" }
    likes_count { 1 }
    reposts_count { 1 }
    tags { [] }
  end
end
