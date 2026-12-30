import React, { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Outlet, Navigate, createRoutesFromElements, matchRoutes, useLocation, useParams } from 'react-router-dom'
import SalesProductShow from './sales/ProductShow'
import PagesTable from './pages/PagesTable'
import PagesEditor from './pages/PagesEditor'
import PagesShow from './pages/PagesShow'
import EmailTemplateEditor from './email-templates/EmailTemplateEditor'
import NewsletterPage from './newsletter/NewsletterPage'
import useAuthStore from '@/stores/authStore'
import CartSignInDialog from './cart/CartSignInDialog'
import { useActionCable } from '../hooks/useActionCable'
import ArticlesIndex from './articles/Index'
import ArticleShow from './articles/Show'
import UserMenu from './shared/UserMenu'
import AudioPlayer from './audio_player'
import Login from './auth/Login'
import Register from './auth/Register'
import ForgotPassword from './auth/ForgotPassword'
import EditPassword from './auth/EditPassword'
import { AuthFrame } from './auth/AuthPage'
import AcceptInvitation from './users/AcceptInvitation'
import TrackShow from './tracks/Show'
import TrackMastering from './tracks/TrackMastering'
import TracksIndex from './tracks/Index'
import Home from './home/Index'
import GalleryHome from './gallery/GalleryHome'
import Magazine from "./gallery/Magazine"
import Store from "./gallery/Store"
import ProductDetail from "./gallery/ProductDetail"
import ArticleReader from "./gallery/ArticleReader"
import ArtistDirectory from "./gallery/ArtistDirectory"
import CatalogSearch from "./gallery/CatalogSearch"
import ArtistTracks from "./gallery/ArtistTracks"
import RecordCollection from "./gallery/RecordCollection"
import SavedTracks from './gallery/SavedTracks'
import PlaylistsIndex from './playlists/Index'
import PlaylistShow from './playlists/Show'
import UserShow from './users/Show'
import UserTracks from './users/Tracks'
import EventShow from './events/Show'
import EventsIndex from './events/Index'
import EventDirectory from "./gallery/EventDirectory"
import EventAdmission from './events/EventAdmission'
import EventTicketShow from './event_tickets/EventTicketShow'
import UserPlaylists from './users/Playlists'
import UserArticles from './users/Articles'
import UserReposts from './users/Reposts'
import UserArtists from './users/Artists'
import ArtistsIndex from './artists/Index'
import AccountConnectionForm from './artists/AccountConnectionForm'
import UserAlbums from './users/Albums'
import UserInsights from './users/Insights'
import UserAbout from './users/About'
import PodcastLayout from './podcasts/Layout'
import PodcastsIndex from './podcasts/Index'
import PodcastShow from './podcasts/Show'
import UserHome from './users/Home'
import UserProducts from './users/Products'
// import ProductShow from './users/ProductShow'
import ProductShow from "./products/ProductShow"
import UserLinks from './users/Links'
import MyArticles from './articles/MyArticles'
import MyEvents from './events/MyEvents'
import EditArticle from './articles/EditArticle'
import PressKitPage from './press_kit/PressKitPage'
import EventEdit from "./events/EventEdit"
import EventSiteEditor from "./events/EventSiteEditor"
import EventSitePreview from "./events/EventSitePreview"
import Overview from "./events/sections/Overview"
import Schedule from "./events/sections/Schedule"
import Teams from "./events/sections/Teams"
import Tickets from "./events/sections/Tickets"
import Site from "./events/sections/Site"
import EventLists from "./events/sections/EventLists"
import Streaming from "./events/sections/Streaming"
import Attendees from "./events/sections/Attendees"
import Recordings from "./events/sections/Recordings"
import Reports from "./events/sections/Reports"
import Settings from "./events/sections/Settings"
import { Toaster } from "@/components/ui/toaster"
import { useToast } from '@/hooks/use-toast'

import MySales from "./sales/MySales"
import MyPurchases from "./purchases/MyPurchases"
import MySettings from "./users/MySettings"
import SearchView from "./search/SearchView"

import ProfileForm from "./users/settings/ProfileForm"
import AccountCredentials from "./users/settings/AccountCredentials"
import NotificationSettings from "./users/settings/NotificationSettings"
import SocialLinksSettings from "./users/settings/SocialLinksSettings"
import PodcastSettings from "./users/settings/PodcastSettings"
import IntegrationsSettings from "./users/settings/IntegrationsSettings"
import StripeSettings from "./users/settings/StripeSettings"
import TransbankSettings from "./users/settings/TransbankSettings"
import InvitationsSettings from "./users/settings/InvitationsSettings"
import RadioSettings from "./users/settings/RadioSettings"
import RadioPage from "./users/RadioPage"

import ReleasesList from "./releases/ReleasesList"
import ReleaseForm from "./releases/ReleaseForm"
import ReleaseEditor from "./releases/ReleaseEditor"
import ReleasePreview from "./releases/ReleasePreview"
import ReleasePagesPreview from "./page-preview/[id]/page"
import AlbumPagesShow from "./albums/AlbumPagesShow"

import AlbumsIndex from "./albums/Index"
import StoreIndex from "./store/Index"
import ProductNew from "./products/New"
import ProductEdit from "./products/Edit"
import StripeSellerSetupDialog from "./products/shared/StripeSellerSetupDialog"
import GearForm from "./products/gear/Form"
import MusicForm from "./products/music/Form"
import MerchForm from "./products/merch/Form"
import AccessoryForm from "./products/accessory/Form"
import ServiceForm from "./products/service/Form"
import { ServiceBookings } from "./ServiceBookings"
import { ServiceBookingDetail } from "./ServiceBookings/ServiceBookingDetail"
import { ServiceBookingProposals } from "./ServiceBookingProposals"
import { ServiceBookingProposalDetail } from "./ServiceBookingProposals/ServiceBookingProposalDetail"
import NewTrack from "./tracks/NewTrack"
import CategoryView from "./store/CategoryView"
import { InterestAlertDemo } from "./shared/alerts"

import CheckoutSuccess from "./checkout/CheckoutSuccess"
import CheckoutFailure from "./checkout/CheckoutFailure"
import EventCheckoutSuccess from "./checkout/EventCheckoutSuccess"
import ConversationsIndex, { MessagesFrame } from "./messaging/ConversationsIndex"

import CoursesAdminPage from "./courses/CoursesAdminPage"
import CoursesIndex from "./courses/index"
import CourseShow from "./courses/show"
import CourseDirectory from "./gallery/CourseDirectory"
import CourseDetail from "./gallery/CourseDetail"
import CourseForm from "./courses/form"
import LessonShow from "./courses/lessonShow"
import LessonDetail from "./gallery/LessonDetail"

import SpinningVideo from "./spinning-video"
import AppMusicLibraryLayout from "./shared/AppMusicLibraryLayout"
import { MusicLibraryDrawer } from "./shared/MusicLibrary"
import { useIsMobile } from "@/hooks/use-mobile"
import { TrackVideoDrawer } from "./shared/TrackVideoSidebar"
import TenantThemeProvider from "./tenants/TenantThemeProvider"
import LikedTracks from "./library/LikedTracks"


import { Footer, ScrollRestoration, LoadingSpinner } from '@/components/shared'

import { useLocaleStore } from "@/stores/locales"
import { cn } from "@/lib/utils"
import { rememberSignInReturnPath } from '@/lib/sign-in-return-path'
import AdminLayout from "./admin/AdminLayout"
import AdminDashboardPage from "./admin/AdminDashboardPage"
import AdminEventSalesPage from "./admin/AdminEventSalesPage"
import AdminBookingsPage from "./admin/AdminBookingsPage"
import AdminIpBlocksPage from "./admin/AdminIpBlocksPage"
import AdminListeningPage from "./admin/AdminListeningPage"
import AdminResourceListPage from "./admin/AdminResourceListPage"
import AdminResourceFormPage from "./admin/AdminResourceFormPage"
import AdminTrackShowPage from "./admin/AdminTrackShowPage"
import TenantOnboarding from "./tenants/TenantOnboarding"
import TenantDashboard from "./tenants/TenantDashboard"
import TenantSettings from "./tenants/TenantSettings"
import TenantBilling from "./tenants/TenantBilling"
import TenantInactive from "./tenants/TenantInactive"

function RequireAuth({ children }) {
  const { currentUser, loading: currentUserLoading } = useAuthStore()
  const location = useLocation()

  if (currentUserLoading) {
    return <LoadingSpinner />
  }

  if (!currentUser && !currentUserLoading) {
    return <Navigate to="/users/sign_in" state={{ from: location }} replace />
  }

  return children
}

function RequireNewsletterAccess({ children }) {
  const { currentUser, loading: currentUserLoading } = useAuthStore()
  const location = useLocation()

  if (currentUserLoading) {
    return <LoadingSpinner />
  }

  if (!currentUser) {
    return <Navigate to="/users/sign_in" state={{ from: location }} replace />
  }

  if (!currentUser.can_send_newsletter) {
    return <Navigate to="/" replace />
  }

  return children
}

function RequireMasteringAccess({ children }) {
  const { currentUser, loading: currentUserLoading } = useAuthStore()
  const location = useLocation()

  if (currentUserLoading) {
    return <LoadingSpinner />
  }

  if (!currentUser) {
    return <Navigate to="/users/sign_in" state={{ from: location }} replace />
  }

  if (!currentUser.mastering_allowed) {
    return <Navigate to="/" replace />
  }

  return children
}

function RequireAdmin({ children }) {
  const { currentUser, loading: currentUserLoading } = useAuthStore()
  const location = useLocation()

  if (currentUserLoading) {
    return <LoadingSpinner />
  }

  if (!currentUser) {
    return <Navigate to="/users/sign_in" state={{ from: location }} replace />
  }

  return children
}

function RequireProductSellerSetup({ children }) {
  const { currentUser, loading: currentUserLoading } = useAuthStore()
  const location = useLocation()

  if (currentUserLoading) {
    return <LoadingSpinner />
  }

  if (!currentUser) {
    return <Navigate to="/users/sign_in" state={{ from: location }} replace />
  }

  if (!currentUser.can_sell_products) {
    return <Navigate to={`/${currentUser.username}/products/new`} replace />
  }

  if (!currentUser.can_create_products) {
    return <StripeSellerSetupDialog backPath={`/${currentUser.username}/products`} />
  }

  return children
}

function LegacyPagesIndexRedirect() {
  return <Navigate to="/admin/pages" replace />
}

function LegacyPagesEditorRedirect() {
  const { id } = useParams()

  return <Navigate to={`/admin/pages/${id}/edit`} replace />
}

function ArtistRecords({ scope }) {
  const { username } = useParams()
  if (scope === "tracks" || scope === "mixes") return <ArtistTracks username={username} mode={scope} />
  return <RecordCollection scope={scope} username={username} />
}

const catalogLayout = { catalog: true }

function AppContent() {
  const { currentUser } = useAuthStore()
  const isMobile = useIsMobile()
  const { subscribe, unsubscribe } = useActionCable()
  const client = useQueryClient()
  const { toast } = useToast()
  const { currentLocale } = useLocaleStore()
  const location = useLocation()

  useEffect(() => {
    rememberSignInReturnPath(location)
  }, [location.pathname, location.search, location.hash])

  useEffect(() => {
    const flashElement = document.getElementById('flash-messages')
    if (flashElement) {
      try {
        const flashMessages = JSON.parse(flashElement.textContent || '{}')
        Object.entries(flashMessages).forEach(([type, message]) => {
          toast({
            description: message,
            variant: type === 'error' ? 'destructive' : undefined
          })
        })
      } catch (e) {
        console.error('Error parsing flash messages:', e)
      }
    }
  }, [toast])

  const handleNotification = (data) => {
    const { type, message, title, ...rest } = data

    switch (type) {
      case "new_message":
      case "new_conversation":
      case "conversation_status_changed":
        if (type === "new_message") useAuthStore.getState().incrementUnreadMessagesCount()
        client.invalidateQueries({ queryKey: ["inbox", currentUser.id] })
        break
      case 'success':
      case 'error':
      case 'warning':
      case 'info':
        toast({
          title: title || type.charAt(0).toUpperCase() + type.slice(1),
          description: message,
          variant: type === 'error' ? 'destructive' : undefined,
          ...rest
        })
        break

      default:
        console.log('Unhandled notification:', data)
    }
  }

  useEffect(() => {
    if (currentUser) {
      // Subscribe to user-specific notifications
      subscribe("NotificationsChannel",
        { user_id: currentUser.id },
        {
          received: handleNotification
        }
      )

      // Subscribe to global events
      subscribe('GlobalChannel', {}, {
        received: handleNotification
      })

      return () => {
        unsubscribe('NotificationsChannel')
        unsubscribe('GlobalChannel')
      }
    }
  }, [currentUser?.id, subscribe, unsubscribe, client])

  console.info("LOCATION: ", location)

  const isPodcastRoute = /^\/[^/]+\/podcasts(\/|$)/.test(location.pathname)
  const isEventShowRoute = /^\/events\/[^/]+$/.test(location.pathname)
  const isAdmissionRoute = /^\/events\/[^/]+\/admission$/.test(location.pathname)
  const isArticleEditRoute = /^\/articles\/[^/]+\/edit$/.test(location.pathname)
  const isAlbumShowRoute = /^\/albums\/[^/]+$/.test(location.pathname)
  const isPageShowRoute = /^\/pages\/[^/]+$/.test(location.pathname)
  const isEmailTemplateEditRoute = /^\/email-templates\/[^/]+\/edit$/.test(location.pathname)
  const isAdminRoute = location.pathname === "/admin" || location.pathname.startsWith("/admin/")
  const isTenantInactiveRoute = location.pathname === "/inactive"
  const isRadioRoute = /^\/[^/]+\/radio$/.test(location.pathname)
  const isBroadcastHomeRoute =
    location.pathname === "/" &&
    !window.ENV?.TENANT_CENTRAL &&
    window.ENV?.TENANT_TEMPLATE === "broadcast"
  const isImmersiveStorefrontRoute = isRadioRoute || isBroadcastHomeRoute
  const gallery = window.ENV?.TENANT_CENTRAL === true
  const authPage = /^\/(?:forgot-password|users\/(?:sign_in|sign_up|password\/(?:new|edit)|confirmation(?:\/new)?))\/?$/.test(location.pathname)
  const messagesPage = /^\/conversations(?:\/|$)/.test(location.pathname)
  const PageFrame = authPage ? AuthFrame : messagesPage ? MessagesFrame : React.Fragment

  const shouldShowMusicLibraryLayout =
    !isAdminRoute &&
    !isTenantInactiveRoute &&
    !isImmersiveStorefrontRoute &&
    !isAdmissionRoute &&
    !isEventShowRoute &&
    !isArticleEditRoute &&
    !isAlbumShowRoute &&
    !isPageShowRoute &&
    !isEmailTemplateEditRoute &&
    !isPodcastRoute &&
    !authPage &&
    !location.pathname.includes("editor") &&
    !location.pathname.includes("preview") &&
    !location.pathname.includes("conversations") &&
    !location.pathname.includes("press-kit") &&
    !location.pathname.includes("page-builder")

  const routes = (
    <Routes>
      <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Navigate to="commerce" replace />} />
        <Route path="commerce" element={<AdminDashboardPage />} />
        <Route path="listening" element={<AdminListeningPage />} />
        <Route path="event-sales" element={<AdminEventSalesPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="ip_blocks" element={<AdminIpBlocksPage />} />
        <Route path="pages" element={<PagesTable />} />
        <Route path="pages/:id/edit" element={<PagesEditor />} />
        <Route path=":resourceKey" element={<AdminResourceListPage />} />
        <Route path=":resourceKey/new" element={<AdminResourceFormPage createMode={true} />} />
        <Route path="tracks/:id" element={<AdminTrackShowPage />} />
        <Route path=":resourceKey/:id" element={<AdminResourceFormPage />} />
      </Route>

      <Route path="/pages" element={<RequireAdmin><LegacyPagesIndexRedirect /></RequireAdmin>} />
      <Route path="/pages/:id/edit" element={<RequireAdmin><LegacyPagesEditorRedirect /></RequireAdmin>} />
      <Route path="/pages/:slug" element={<PagesShow />} />
      <Route path="/newsletter" element={<RequireNewsletterAccess><Navigate to="/newsletter/contacts" replace /></RequireNewsletterAccess>} />
      <Route path="/newsletter/:tab" element={<RequireNewsletterAccess><NewsletterPage /></RequireNewsletterAccess>} />
      <Route path="/email-templates" element={<RequireNewsletterAccess><Navigate to="/newsletter/templates" replace /></RequireNewsletterAccess>} />
      <Route path="/email-templates/:id/edit" element={<RequireNewsletterAccess><EmailTemplateEditor /></RequireNewsletterAccess>} />

      <Route path="/users/sign_in" element={<Login />} />
      <Route path="/users/sign_up" element={<Register />} />
      <Route path="/users/invitation/accept" element={<AcceptInvitation />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/users/password/new" element={<ForgotPassword />} />
      <Route path="/users/password/edit" element={<EditPassword />} />
      <Route path="/users/confirmation/new" element={<ForgotPassword key="confirmation" confirmation />} />
      <Route path="/users/confirmation" element={<ForgotPassword key="invalid-confirmation" confirmation />} />
      <Route path="/tenants/new" element={<RequireAuth><TenantOnboarding /></RequireAuth>} />
      <Route path="/tenants" element={<RequireAuth><TenantDashboard /></RequireAuth>} />
      <Route path="/tenants/:id/settings" element={<RequireAuth><TenantSettings /></RequireAuth>} />
      <Route path="/billing" element={<RequireAuth><TenantBilling /></RequireAuth>} />
      <Route path="/inactive" element={<TenantInactive />} />


      <Route path="/" handle={catalogLayout} element={gallery ? <GalleryHome /> : <Home />} />
      <Route path="/albums/:slug" element={<AlbumPagesShow />} />

      <Route path="/courses" handle={catalogLayout} element={gallery ? <CourseDirectory /> : <CoursesIndex />} />

      <Route path="/courses/new" element={<RequireAuth> <CourseForm /> </RequireAuth>} />
      <Route path="/courses/:id/edit" element={<RequireAuth> <CourseForm /> </RequireAuth>} />
      <Route path="/courses/mine" element={<RequireAuth> <CoursesAdminPage /> </RequireAuth>} />
      <Route path="/courses/:id" handle={catalogLayout} element={gallery ? <CourseDetail /> : <CourseShow />} />
      <Route path="/courses/:id/lessons/:lesson_id" handle={catalogLayout} element={gallery ? <LessonDetail /> : <LessonShow />} />

      <Route path="/sales" element={<RequireAuth><MySales /></RequireAuth>} />
      <Route path="/sales/:id/product_show" element={<RequireAuth><SalesProductShow /></RequireAuth>} />
      <Route path="/purchases" element={<RequireAuth><MyPurchases /></RequireAuth>} />
      <Route path="/purchases/:tab" element={<RequireAuth><MyPurchases /></RequireAuth>} />
      <Route path="/articles" handle={catalogLayout} element={gallery ? <Magazine /> : <ArticlesIndex />} />
      <Route path="/articles/c/:categorySlug" handle={catalogLayout} element={gallery ? <Magazine /> : <ArticlesIndex />} />

      <Route path="/articles/mine" element={<RequireAuth><MyArticles /></RequireAuth>} />
      <Route path="/articles/:id/edit" element={<RequireAuth><EditArticle /></RequireAuth>} />
      <Route path="/articles/:slug/preview" handle={catalogLayout} element={gallery ? <ArticleReader preview /> : <ArticleShow preview />} />
      <Route path="/articles/:slug" handle={catalogLayout} element={gallery ? <ArticleReader /> : <ArticleShow />} />

      <Route path="/events" handle={catalogLayout} element={gallery ? <EventDirectory /> : <EventsIndex />} />
      <Route path="/events/mine" element={<RequireAuth><MyEvents /></RequireAuth>} />
      <Route path="/events/:slug" handle={catalogLayout} element={<EventShow gallery={gallery} />} />
      <Route path="/events/:slug/admission" element={<RequireAuth><EventAdmission /></RequireAuth>} />
      <Route path="/events/:slug/reports" element={<RequireAuth><main className="container mx-auto max-w-6xl py-6"><Reports /></main></RequireAuth>} />
      <Route path="/events/:slug/editor" element={<RequireAuth><EventSiteEditor /></RequireAuth>} />
      <Route path="/events/:slug/preview" element={<RequireAuth><EventSitePreview /></RequireAuth>} />
      <Route path="/events/:slug/preview/:pageId" element={<RequireAuth><EventSitePreview /></RequireAuth>} />
      <Route path="/events/:slug/edit" element={<RequireAuth><EventEdit /></RequireAuth>}>
        <Route index element={<Overview />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="teams" element={<Teams />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="site" element={<Site />} />
        <Route path="email-lists" element={<EventLists />} />
        <Route path="streaming" element={<Streaming />} />
        <Route path="attendees" element={<Attendees />} />
        <Route path="recordings" element={<Recordings />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="/events/:slug/event_purchases/:purchase_id/failure" element={<CheckoutFailure />} />
      <Route path="/events/:slug/event_purchases/:purchase_id/success" element={<EventCheckoutSuccess />} />
      <Route path="/events/:slug/event_tickets/:id" element={<EventTicketShow />} />

      <Route path="/turn" element={<SpinningVideo />} />
      <Route path="/tracks" handle={catalogLayout} element={<TracksIndex gallery={gallery} />} />
      <Route path="/dj-sets" handle={catalogLayout} element={<TracksIndex gallery={gallery} mode="dj_sets" endpoint="/dj-sets.json" showSupplemental={false} />} />
      <Route path="/tracks/new" handle={catalogLayout} element={<RequireAuth><NewTrack /></RequireAuth>} />
      <Route path="/insights" handle={catalogLayout} element={<RequireAuth><UserInsights /></RequireAuth>} />
      <Route path="/tracks/:slug/masterings" element={<RequireMasteringAccess><TrackMastering /></RequireMasteringAccess>} />
      <Route path="/tracks/:slug/masterings/new" element={<RequireMasteringAccess><TrackMastering /></RequireMasteringAccess>} />
      <Route path="/tracks/:slug/masterings/:masterId" element={<RequireMasteringAccess><TrackMastering /></RequireMasteringAccess>} />
      <Route path="/tracks/:slug" handle={catalogLayout} element={<TrackShow gallery={gallery} />} />
      <Route path="/playlists" handle={catalogLayout} element={gallery ? <RecordCollection /> : <PlaylistsIndex />} />
      <Route path="/playlists/:slug" handle={catalogLayout} element={<PlaylistShow gallery={gallery} />} />
      <Route path="/releases" element={<ReleasesList />} />
      <Route path="/releases/new" element={<ReleaseForm />} />
      <Route path="/releases/:id/edit" element={<ReleaseForm />} />
      <Route path="/releases/:id/editor" key="release-editor" element={<RequireAuth><ReleaseEditor key={"release-editor"} /></RequireAuth>} />

      <Route path="/releases/:id/preview" element={<ReleasePagesPreview />} />
      <Route path="/releases/:id/preview/:pageId" element={<ReleasePagesPreview />} />
      <Route path="/releases/:id" element={<ReleasePreview />} />
      <Route path="/albums" handle={catalogLayout} element={<AlbumsIndex gallery={gallery} />} />
      <Route path="/artists" handle={catalogLayout} element={gallery ? <ArtistDirectory /> : <ArtistsIndex />} />
      <Route path="/store" handle={catalogLayout} element={gallery ? <Store /> : <StoreIndex />} />
      <Route path="/store/:type" handle={catalogLayout} element={gallery ? <Store /> : <CategoryView />} />
      {gallery && <Route path="/products" element={<Navigate to="/store?view=all" replace />} />}
      {gallery && <Route path="/:username?/products/:slug" handle={catalogLayout} element={<ProductDetail />} />}
      <Route path="/demo/alerts" element={<InterestAlertDemo />} />
      <Route path="/:username/products/new" element={<RequireAuth><ProductNew /></RequireAuth>} />
      <Route path="/:username/products/gear/new" element={<RequireProductSellerSetup><GearForm /></RequireProductSellerSetup>} />
      <Route path="/:username/products/music/new" element={<RequireProductSellerSetup><MusicForm /></RequireProductSellerSetup>} />
      <Route path="/:username/products/merch/new" element={<RequireProductSellerSetup><MerchForm /></RequireProductSellerSetup>} />
      <Route path="/:username/products/accessory/new" element={<RequireProductSellerSetup><AccessoryForm /></RequireProductSellerSetup>} />
      <Route path="/:username/products/service/new" element={<RequireProductSellerSetup><ServiceForm /></RequireProductSellerSetup>} />
      <Route path="/:username/products/:slug/edit" element={<RequireAuth><ProductEdit /></RequireAuth>} />
      <Route path="/:username/podcasts" element={<PodcastLayout />}>
        <Route index element={<PodcastsIndex />} />
        <Route path=":id" element={<PodcastShow />} />
      </Route>
      {!gallery && <Route path="/:username/about" element={<UserAbout />} />}
      <Route path="/:username/links" element={<UserLinks />} />
      <Route path="/:username/radio" element={<RadioPage />} />
      <Route path="/:username/settings" handle={catalogLayout} element={<RequireAuth><MySettings /></RequireAuth>}>
        <Route index element={<ProfileForm />} />
        <Route path="profile" element={<ProfileForm />} />
        <Route path="email" element={<AccountCredentials key="email" email />} />
        <Route path="notifications" element={<NotificationSettings />} />
        <Route path="social_links" element={<SocialLinksSettings />} />
        <Route path="podcast" element={<PodcastSettings />} />
        <Route path="radio" element={<RadioSettings />} />
        <Route path="integrations" element={<IntegrationsSettings />} />
        <Route path="stripe" element={<StripeSettings />} />
        <Route path="transbank" element={<TransbankSettings />} />
        <Route path="invitations" element={<InvitationsSettings />} />
        <Route path="security" element={<AccountCredentials key="security" />} />
      </Route>

      <Route path="/checkout/success" element={<CheckoutSuccess />} />
      <Route path="/checkout/failure" element={<CheckoutFailure />} />

      <Route path="/conversations" element={<RequireAuth><ConversationsIndex /></RequireAuth>} />
      <Route path="/conversations/new" element={<RequireAuth><ConversationsIndex composing /></RequireAuth>} />
      <Route path="/conversations/:conversationId" element={<RequireAuth><ConversationsIndex /></RequireAuth>} />

      <Route path="/search" handle={catalogLayout} element={gallery ? <CatalogSearch /> : <SearchView />} />
      <Route path="/library/likes" handle={catalogLayout} element={<RequireAuth>{gallery ? <SavedTracks /> : <LikedTracks />}</RequireAuth>} />
      <Route path="/service_bookings" element={<RequireAuth><ServiceBookings /></RequireAuth>} />
      <Route path="/service_bookings/:id" element={<RequireAuth><ServiceBookingDetail /></RequireAuth>} />
      <Route path="/service_booking_proposals" element={<RequireAuth><ServiceBookingProposals /></RequireAuth>} />
      <Route path="/service_booking_proposals/:id" element={<RequireAuth><ServiceBookingProposalDetail /></RequireAuth>} />
      <Route path="/account_connections/new" element={<RequireAuth><AccountConnectionForm /></RequireAuth>} />

      <Route path="/:username/press-kit" element={<PressKitPage />} />

      <Route path="/:username/*" handle={catalogLayout} element={<UserShow gallery={gallery} />}>
        <Route index element={<UserHome />} />
        {gallery && <Route path="about" element={<UserAbout gallery />} />}
        <Route path="tracks" element={gallery ? <ArtistRecords scope="tracks" /> : <UserTracks />} />
        <Route path="mixes" element={gallery ? <ArtistRecords scope="mixes" /> : <UserTracks mode="mixes" />} />
        <Route path="playlists" element={gallery ? <ArtistRecords scope="playlists" /> : <UserPlaylists namespace="playlists" />} />
        <Route path="articles" element={gallery ? <Magazine profile /> : <UserArticles />} />
        <Route path="reposts" element={<UserReposts />} />
        <Route path="artists" element={<UserArtists />} />
        <Route path="albums" element={gallery ? <ArtistRecords scope="albums" /> : <UserPlaylists namespace="albums" />} />
        <Route path="insights" element={<RequireAuth><UserInsights /></RequireAuth>} />
        <Route path="products" element={gallery ? <Store profile /> : <UserProducts />} />
        {!gallery && <Route path="products/:slug" element={<ProductShow />} />}
      </Route>
    </Routes>
  )

  // Match the actual routes: a username can look like another top-level page.
  const catalogPage = gallery && matchRoutes(createRoutesFromElements(routes.props.children), location)
    ?.some(({ route }) => route.handle?.catalog)
  const showPlayerShell = shouldShowMusicLibraryLayout || catalogPage
  const showNavigation = !isAdminRoute && !isAdmissionRoute && !isImmersiveStorefrontRoute

  return (
    <>
      <MusicLibraryDrawer>
        <PageFrame>
          {showNavigation && <UserMenu gallery={gallery} libraryRail={showPlayerShell && !isMobile} />}
          <div className={cn(authPage || messagesPage ? "flex min-h-0 flex-1 flex-col" : showNavigation && "pb-24", shouldShowMusicLibraryLayout && !catalogPage && "px-4 py-4 sm:px-6 lg:px-8", catalogPage && "bg-background text-foreground")}>
            {showPlayerShell ? (
              <AppMusicLibraryLayout gallery={gallery} compact={catalogPage} mobile={isMobile}>{routes}</AppMusicLibraryLayout>
            ) : routes}
          </div>
        </PageFrame>
      </MusicLibraryDrawer>

      <CartSignInDialog />
      {gallery && !showPlayerShell && showNavigation && <TrackVideoDrawer />}
      <Toaster />
      {showNavigation && <AudioPlayer gallery={gallery} />}

      {
        !isAdminRoute &&
        !location.pathname.includes('edit') &&
        !location.pathname.includes('new') &&
        !location.pathname.includes('editor') &&
        !location.pathname.includes('preview') &&
        !location.pathname.includes('albums') &&
        !isPodcastRoute &&
        !location.pathname.includes('page-builder') &&
        !location.pathname.includes('conversations') &&
        !location.pathname.includes('press-kit') &&
        !isAdmissionRoute &&
        !isImmersiveStorefrontRoute &&
        (
          <Footer />
        )
      }
    </>
  )
}

export default function AppRouter() {
  return (
    <TenantThemeProvider theme={window.ENV?.TENANT_THEME} template={window.ENV?.TENANT_TEMPLATE}>
      <BrowserRouter>
        <ScrollRestoration />
        <AppContent />
      </BrowserRouter>
    </TenantThemeProvider>
  )
}
