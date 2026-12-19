require_relative "../lib/constraints/username_route_contrainer"

Rails.application.routes.draw do
  if Rails.env.development?
    get "/sign_in/:id", to: "development_sessions#create", as: :development_tenant_sign_in
  end

  resources :pages do
    collection do
      get :menus
    end
  end
  resources :email_templates, path: "email-templates" do
    collection do
      post :preview
      post :test_send
    end
  end
  namespace :newsletter do
    root to: "dashboard#index"
    post "copilot", to: "copilot#create"
    get "copilot/events", to: "copilot#events"
    get "contacts", to: "dashboard#index"
    get "templates", to: "dashboard#index"
    get "track/open", to: "tracking#open", as: :track_open
    get "track/click", to: "tracking#click", as: :track_click

    resources :contact_lists, path: "contact-lists" do
      member do
        post :import
      end

      resources :contacts, controller: :contact_list_contacts
    end

    resources :audiences do
      collection do
        get :source_options
        post :preview
      end
    end

    resources :broadcasts do
      member do
        post :send_now
        post :clear_metrics
      end
    end
  end
  resources :editor_templates, only: [:index, :create, :destroy], defaults: { format: :json }
  resources :course_enrollments, only: [:create, :show] do
    member do
      post :start_lesson
      post :finish_lesson
    end
  end
  resources :courses do
    collection do
      get :mine
    end
    member do
      get :enrollments
      post :invite
    end
    get "/lessons/:lesson_id", to: "courses#show_lesson", as: :lesson
    resources :course_documents, only: [:index, :create, :destroy] do
      member do
        get :download
      end
    end

    resources :course_modules do
      member do
        patch :move
      end
      resources :lessons do
        resources :course_documents, only: [:index, :create, :destroy]
        member do
          patch :move
          get :stream
        end
      end
    end
  end


  get "/page-builder", to: "application#render_blank"
  get "/search", to: "application#render_blank"
  get "/forgot-password", to: "application#render_blank"
  get "/library/likes", to: "application#render_blank"
  get "/tenants/new", to: "application#render_blank"
  get "/tenants/:id/settings", to: "application#render_blank"
  get "/billing", to: "application#render_blank", as: :billing
  get "/inactive", to: "application#render_blank", as: :tenant_inactive

  resource :tenant_billing, controller: "tenant_billing", only: [:show] do
    post :checkout
    post :portal
  end

  resources :tenants, only: [:index, :show, :create, :update] do
    collection do
      get :availability
    end
    member do
      post :activate
    end
  end


  # Stripe Connect routes
  resource :stripe_connect, only: [:show, :create], controller: :stripe_connect do
    get :reauth
    get :return
    get :status
  end

  resources :conversations do
    member do
      post :archived
      post :close
    end
    resources :messages, only: [:create, :index] do
      member do
        put :mark_as_read
      end
    end
  end
  # API routes
  namespace :api do
    namespace :v1 do
      get 'me', to: 'me#show'
      get 'me/music_library', to: 'me#music_library'
      get 'me/liked_tracks', to: 'me#liked_tracks'
      resources :track_analyses, only: [:create]
      resources :categories, only: [:index]
      get 'tags/popular', to: 'tags#popular'
      
      resources :users, param: :username, only: [] do
        resources :user_links, only: [:index]
      end
      
      resources :user_links, only: [:create, :update, :destroy] do
        collection do
          post :wizard
        end
      end
    end
  end

  # devise_for :users
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Defines the root path route ("/")
  # root "articles#index"

  resources :terms_and_conditions, only: [:index, :show]


  get "/backstage(/*path)", to: redirect("/admin")

  namespace :api do
    namespace :admin do
      get "meta", to: "meta#show"
      get "dashboard", to: "dashboard#show"
      get "listening", to: "listening#show"
      get "event_sales", to: "event_sales#show"
      get "bookings", to: "bookings#show"
      get ":resource_key", to: "resources#index"
      post ":resource_key", to: "resources#create"
      get ":resource_key/:id", to: "resources#show"
      patch ":resource_key/:id", to: "resources#update"
      put ":resource_key/:id", to: "resources#update"
      delete ":resource_key/:id", to: "resources#destroy"
      post ":resource_key/:id/actions/:action_key", to: "resources#action"
    end
  end

  get "/admin(/*path)", to: "application#render_blank"

  #namespace :admin do
  #  root to: 'dashboard#index'
  #  resources :users do
  #    post 'add_filter', on: :collection
  #  end
  #  resources :categories
  #  resources :posts
  #  resources :terms_and_conditions
  #  # Add more admin resources as needed
  #end

  post 'product_cart/add/:product_id', to: 'product_cart#add', as: 'product_cart_add'
  get 'product_cart', to: 'product_cart#show', as: 'product_cart'
  delete 'product_cart/remove/:product_id', to: 'product_cart#remove', as: 'product_cart_remove'

  get 'change_locale', to: 'application#change_locale'
  resources :product_purchases, only: [:index, :show]

  namespace :products do
    get 'services', to: 'services#index'
    get 'music', to: 'music#index'
    get 'accessories', to: 'accessories#index'
    get 'gear', to: 'gear#index'
  end


  resources :products do
    member do
      post 'add_to_cart'
    end
    collection do
      get 'used_gear'
    end
  end

  resources :product_checkout, only: [:create] do
    collection do
      get 'success'
      get 'cancel'
    end
  end
  
  get 'checkout/success', to: 'product_checkout#success', as: :checkout_success
  get 'checkout/failure', to: 'product_checkout#cancel', as: :checkout_failure

  root to: "home#index"
  get "/home", to: "home#index"
  get "/home/:section", to: "home#index"

  get "/searchables", to: "users#index", as: :searchable_users
  # resource :oembed, controller: 'oembed', only: :show
  post "/search", to: "search#create"
  get "/oembed/", to: "oembed#show", as: :oembed
  get "/become/:id", to: "application#become"
  get "/artists", to: "kma/artist_profiles#index"
  get "/artists/apply", to: "kma/artist_applications#new", as: :kma_artist_application
  get "/artists/:slug", to: "kma/artist_profiles#show", as: :kma_artist
  get "/community/artists", to: "users#index"
  get "/catalogue/artists", to: "kma/artist_profiles#index", as: :kma_artist_profiles
  get "/catalogue/artists/:slug", to: "kma/artist_profiles#show", as: :kma_artist_profile
  post "/artist-applications", to: "kma/artist_applications#create"
  post "/legacy-artist-claims", to: "kma/legacy_artist_claims#create"
  patch "/profiles/:id/description", to: "users#update_description", as: :profile_description
  get "/store", to: "store#index"
  
  resources :store do
    collection do
      get :services
      get :performers
      get :music
      get :classes
      get :feedback
      get :accessories
      get :gear
      get :merch
    end
  end
  
  get "/oembed/:track_id", to: "embeds#oembed_show", as: :oembed_show
  get "/oembed/:track_id/private", to: "embeds#oembed_private_show", as: :private_oembed_track
  get "/oembed/sets/:playlist_id", to: "embeds#oembed_show", as: :oembed_playlist_show
  get "/oembed/sets/:playlist_id/private", to: "embeds#oembed_private_show", as: :private_oembed_playlist

  get "/embed/:track_id", to: "embeds#show"
  get "/embed/:track_id/private", to: "embeds#private_track", as: :private_embed
  get "/embed/sets/:playlist_id", to: "embeds#show_playlist", as: :playlist_embed
  get "/embed/sets/:playlist_id/private", to: "embeds#private_playlist", as: :playlist_private_embed

  get "/404" => "errors#not_found"
  get "/500" => "errors#fatal"
  post "webhooks/:provider", to: "webhooks#create", as: :webhooks

  get "/articles/c/:id", to: "articles#index"

  resource :player, controller: "player" do
    member do
      get :tracklist
    end
  end

  scope path: "/api" do
    scope path: "/v1" do
      resources :direct_uploads, only: [:create], controller: "api/v1/direct_uploads"
      resources :audio_direct_uploads, only: [:create], controller: "api/v1/audio_direct_uploads"
    end
  end

  resources :interest_alerts, only: [:create] do
    collection do
      get :status
    end
  end


  resources :articles do
    member do
      get :preview
    end
    collection do

      get :mine
      get :categories
      get :tags
    end
  end

  resources :sales do
    collection do
      get :index
      get :product_show
      get :update
    end

    member do
      get :product_show
      post :refund
    end
  end
  
  resources :purchases do
    collection do
      get :music
      get :tickets
      get :products
    end

    member do
      get :download
      get :check_zip_status
    end
  end

  get "/users/oauth/:provider", to: "users/oauth#show", as: :user_oauth
  post "/users/oauth/:provider", to: "users/oauth#create"
  devise_scope :user do
    get "/users/oauth/:provider/complete", to: "users/omniauth_callbacks#complete", as: :complete_user_oauth
  end

  devise_for :users, 
  # defaults: { format: [:html, :json] },
  controllers: {
    omniauth_callbacks: "users/omniauth_callbacks",
    registrations: "users/registrations",
    sessions: "users/sessions",
    passwords: "users/passwords",
    invitations: 'users/invitations'
  }

  resources :event_webhooks

  get "/events/:id/livestream", to: "event_streaming_services#show", as: :event_livestream
  get "/events/:id/edit/:section", to: "application#render_blank"

  resources :events do
    collection do
      get :mine
    end
    member do
      get :editor
      get :preview
      get "preview/:pageId", action: :preview
      get :schedule
      get :team
      get :tickets
      get :streaming
      get :attendees
      get :recordings
      get :reports, to: "application#render_blank"
      get :settings
    end

    resources :event_hosts
    resources :event_recordings
    resource :admission, only: [:show, :update], controller: :event_admissions do
      post :scan
    end
    resources :event_tickets do
      member do
        get :secret_link
      end
    end
    resources :event_lists do
      member do
        post :import
      end
      resources :event_list_contacts
    end
    resources :event_streaming_services, only: [:new, :update]
    resources :event_attendees, only: [:index] do
      collection do
        get :export_csv
        get :tickets
        post :create_invitation
      end
      member do
        post :refund
      end
    end
    resources :event_reports, only: [:show]
    resources :event_purchases do
      member do
        get :success
        get :failure
      end
    end
  end

  get "/dj-sets", to: "tracks#dj_sets", as: :dj_sets

  get "/tracks/genre/:tag", to: "tags#index", as: :track_tag

  get "/tracks/media/:signed_track_id/:attachment_name", to: "track_media#show", as: :track_media

  resources :tracks do
    collection do
      get :by_id
    end
    resources :masterings, controller: "track_masterings", only: [:index, :new, :create, :show, :destroy] do
      member do
        get :download
        post :retry
      end
    end
    resource :events, only: :show, controller: "tracking_events"
    resource :reposts
    resource :likes
    resources :comments
    resource :embed, only: :show
    resource :sharer, controller: "sharer"
    member do
      get :appears_on
      get :source_metadata
      get :private, to: "tracks#private_access"
    end
    resources :track_purchases do
      member do
        get :success
        get :failure
      end
    end
  end

  resources :photos

  resources :releases do
    member do
      get :editor
      get :preview
      get "preview/:pageId", action: :preview
    end
  end

  resources :playlists do

    collection do
      get :by_id
      get :albums
    end
    resources :comments
    resource :embed, only: :show
    resource :likes
    resource :reposts
    resource :sharer, controller: "sharer"

    resources :releases do
    end

    member do
      post :sort
    end

    resources :playlist_purchases, only: [:new, :create] do
      member do
        get :success
        get :failure
      end
    end

  end

  resources :track_playlists

  mount MissionControl::Jobs::Engine, at: "/jobs"
  mount Mailbin::Engine => :mailbin if Rails.env.development?


  get "/onbehalf/parent/:username", to: "label_auth#back"
  get "/onbehalf/:username", to: "label_auth#add"
  

  resources :account_connections do
    collection do
      get :user_search
      get :impersonate
    end
    member do
      get :approve
      post :approve
    end
  end

  resources :labels
  resources :albums
  resource :spotlight


  resources :service_bookings do
    member do
      patch :confirm
      get :schedule_form
      patch :schedule
      patch :complete
      patch :cancel
      patch :refund
      post :deposit_checkout
      patch :mark_deposit_paid
      patch :confirm_deposit
      post :balance_checkout
      patch :mark_balance_paid
      patch :confirm_balance
      get :feedback_form
    end
  end

  resources :service_booking_proposals, only: [:index, :show, :create] do
    member do
      patch :counter
      patch :accept
      patch :reject
      patch :cancel
    end
  end

  constraints(Constraints::UsernameRouteConstrainer.new) do
    # get ':username/about', to: 'users#about', as: :user_about
    # get ':username/stats', to: 'users#stats', as: :user_stats
    # Same route as before, only within the constraints block
    resources :users, path: "" do
      resource :insights
      resources :artists, controller: "label_artists"
      resource :spotlight
      resources :user_links, path: 'links' do
        collection do
          get 'wizard/new', to: 'user_links/wizard#new', as: :wizard_new
          post 'wizard/configure', to: 'user_links/wizard#configure', as: :configure_wizard
          post 'wizard', to: 'user_links/wizard#create', as: :wizard
        end
      end
      resources :settings, param: :section, controller: "user_settings"
      resources :invitations, controller: "user_invitations"
      resources :integrations, controller: "user_integrations"
      resources :reposts, controller: "user_reposts", only: [:create]
      resources :follows, controller: "user_follows", only: [
        :index, :create, :destroy
      ]



      namespace :products, path: :products do

        resources :music do
          collection do
            get :search
          end
        end
    
        resources :gear do
          collection do
            get :search
            get :brands
          end
        end
    
        resources :merch do
          collection do
            get :search
          end
        end
    
        resources :accessory do
          collection do
            get :search
          end
        end

        resources :service do
          collection do
            get :search
          end
        end
      end

      resources :products do
        collection do
          get :used_gear
        end
      end
      resources :coupons

      resources :podcaster_hosts, only: [:new, :create, :destroy]
      resources :podcasts, controller: "podcasts" do
        collection do
          get :podcaster_info
          get :about
        end
      end
      get 'podcast/rss', to: 'podcasts#rss', defaults: { format: 'rss' }, as: :rss_podcast
      get "followers", to: "user_follows#followers"
      get "followees", to: "user_follows#followees"
      get "/tracks", to: "users#tracks"
      get "/tracks/search", to: "users#search_tracks"
      get "/mixes", to: "users#mixes"
      get "/playlists", to: "users#playlists"
      get "/all_playlists", to: "users#all_playlists"
      get "/playlists_filter", to: "users#playlists_filter"
      get "/reposts", to: "users#reposts"
      get "/albums", to: "users#albums"
      get "/about", to: "users#about"
      get "/radio", to: "users#radio", as: :radio
      get "/radio/status", to: "users#radio_status", as: :radio_status, defaults: { format: :json }
      get "/label_artists", to: "users#artists", as: :label_artists

      get "/articles", to: "users#articles"
      
      # Press Kit routes
      get "/press-kit", to: "press_kits#show", as: :press_kit
      patch "/press-kit", to: "press_kits#update"
      
      member do
        get :playlists, format: :json, to: 'users#playlists_api'
      end
    end
  end

  post 'ai_enhancements/enhance', to: 'ai_enhancements#enhance'

  get "turn", to: "turn#show"
  post "turn/generate_video", to: "turn#generate_video"
  # mount Plain::Engine => "/plain"
end
