import React, { useEffect, useState } from "react";
import { useParams, Link, Outlet, useLocation } from "react-router-dom";
import { get, post } from "@rails/request.js";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Play, Pause, Share2, ThumbsUp, Menu, UserX2 } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ArtistProfile from "../gallery/ArtistProfile"
import { GalleryLoading } from "../gallery/TrackGallery"
import { useToast } from "@/hooks/use-toast"
import ProfileSkeleton from "./ProfileSkeleton";
import { motion } from "framer-motion";

import useAudioStore from "../../stores/audioStore";
import useAuthStore from "../../stores/authStore";
import useArtistStore from "../../stores/artistStore";
import { ModernTrackCell } from "../tracks/TrackCell";
import clsx from "clsx";
import Sidebar from "./Sidebar";
import I18n from "@/stores/locales";
import { InterestAlert } from "../shared/alerts";
import { getUserDisplayName } from "@/utils/userDisplayName";
import DescriptionEditor from "./DescriptionEditor";

export default function UserShow({ gallery = false }) {
  const { toast } = useToast();
  const client = useQueryClient();
  const { username } = useParams();
  const location = useLocation();
  // const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true);
  const [menuItems, setMenuItems] = useState([]);
  const [userErrorMessage, setUserErrorMessage] = useState(null);
  const currentTrackId = useAudioStore(state => state.currentTrackId);
  const isPlaying = useAudioStore(state => state.isPlaying);
  const { play, pause } = useAudioStore.getState();
  const { currentUser } = useAuthStore();
  const {
    reset: resetArtists,
    setArtist: setUser,
    artist: user,
  } = useArtistStore();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setUserErrorMessage(null);
    const fetchUser = async () => {
      try {
        const response = await get(`/${username}.json`);
        if (response.ok) {
          const data = await response.json;
          if (cancelled) return;
          setUser(data.user);
          setMenuItems(data.user.menu_items);
        } else {
          const data = await response.json;
          if (cancelled) return;
          if (data.error) {
            setUser(null);
            setUserErrorMessage(data.error);
          }
        }
      } catch (error) {
        if (!cancelled) setUserErrorMessage(I18n.t("users.show.error_fetching"));
        console.error(I18n.t("users.show.error_fetching"), error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUser();
    return () => {
      cancelled = true;
      resetArtists();
    };
  }, [username, resetArtists, currentUser?.id]);

  const handlePlay = (trackId) => {
    if (`${currentTrackId}` === `${trackId}` && isPlaying) {
      pause();
    } else {
      play(trackId);
    }
  };

  if (loading) {
    return gallery ? <GalleryLoading /> : <ProfileSkeleton />;
  }

  if (
    !user &&
    !loading &&
    userErrorMessage &&
    ((currentUser && currentUser.username !== username) || !currentUser)
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-default">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="w-[350px] text-center">
            <CardContent className="pt-6">
              <motion.div
                animate={{
                  rotate: [0, 10, -10, 10, 0],
                  scale: [1, 1.1, 1],
                }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="flex justify-center mb-4"
              >
                <UserX2 className="h-16 w-16 text-primary" />
              </motion.div>
              <h2 className="text-2xl font-bold mb-2">404</h2>
              <p className="text-muted-foreground mb-4">
                {I18n.t("users.show.not_found")}
                <br />
                {userErrorMessage && <span>: {userErrorMessage}</span>}
              </p>
              <Button variant="default" onClick={() => window.history.back()}>
                {I18n.t("common.go_back")}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (
    !user &&
    !loading &&
    userErrorMessage &&
    currentUser &&
    currentUser.username == username
  ) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <InterestAlert type="artist" onSubmit={() => { }} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const displayName = getUserDisplayName(user);
  const isProductsIndex = location.pathname === `/${username}/products`;

  function patchArtist(patch) {
    const current = useArtistStore.getState().artist;
    if (current?.id === user.id) setUser({ ...current, ...patch });
  }

  async function follow() {
    try {
      const response = await post(`/${username}/follows.json`, { responseKind: "json" });
      if (!response.ok) throw new Error();
      const { is_following, following_count } = await response.json;
      patchArtist({ is_following, stats: { ...user.stats, following_count } });
      client.invalidateQueries({ queryKey: ["music-library", currentUser.id] });
      client.invalidateQueries({ queryKey: ["panel-artist", window.ENV.TENANT_ID, username, currentUser.id] });
    } catch {
      toast({ description: I18n.t("gallery.follow_error"), variant: "destructive" });
    }
  }

  const editor = currentUser && user.can_edit_description && (
    <DescriptionEditor key={user.id} user={user} gallery={gallery} onSaved={bio => patchArtist({ bio })} />
  );

  if (gallery) {
    return (
      <ArtistProfile key={user.id} user={user} menuItems={menuItems} editor={editor} onFollow={follow}
        owner={currentUser?.id === user.id} signedIn={!!currentUser}
        context={{ user, handlePlay, currentTrackId, isPlaying, gallery }} />
    );
  }

  return (
    <div className="bg-default text-default min-h-screen">
      {/* Profile Header */}
      <div className="relative h-56">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${user.profile_header_url.large})` }}
        >
          <div className="absolute inset-0 bg-black/50" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-end space-x-6">
            <img
              src={user.avatar_url.medium}
              alt={user.username}
              className="w-32 h-32 rounded-full border-4 border-default"
            />

            <div>
              <div className="flex items-center gap-2">
                <h1 className="sm:text-4xl text-2xl font-bold text-white">
                  {displayName}
                </h1>
                {editor}
              </div>

              {!user.hide_username_from_profile && (
                <p className="text-lg text-muted-foreground">
                  @{user.username}
                </p>
              )}

              {(user.city || user.country) && (
                <p className="text-muted-foreground">
                  {[user.city, user.country]
                    .filter(Boolean)
                    .join(I18n.t("users.show.location.separator"))}
                </p>
              )}

              <div className="mt-4 flex items-center space-x-6">
                <div className="flex sm:flex-row flex-col sm:space-x-4 text-sm">
                  <div>
                    <span className="font-medium text-white">
                      {user.stats.tracks_count}
                    </span>
                    <span className="text-muted-foreground ml-1">
                      {I18n.t("profile.tracks").toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-white">
                      {user.stats.mixes_count || 0}
                    </span>
                    <span className="text-muted-foreground ml-1">
                      {I18n.t("profile.mixes").toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-white">
                      {user.stats.followers_count}
                    </span>
                    <span className="text-muted-foreground ml-1">
                      {I18n.t("profile.followings").toLowerCase()}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-white">
                      {user.stats.following_count}
                    </span>
                    <span className="text-muted-foreground ml-1">
                      {I18n.t("profile.followers").toLowerCase()}
                    </span>
                  </div>
                </div>

                {currentUser && currentUser.id !== user.id && (
                  <Button
                    variant={user.is_following ? "outline" : "secondary"}
                    onClick={follow}
                  >
                    {user.is_following
                      ? I18n.t("profile.following")
                      : I18n.t("profile.follow")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="mb-8 border-b border-default">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop Navigation */}
          <ul className="hidden md:flex space-x-8">
            {menuItems.map(
              (item) =>
                !item.hidden && (
                  <li key={item.name}>
                    <Link
                      to={item.to}
                      className={clsx(
                        "inline-flex items-center py-4 px-1 border-b-2 text-sm font-medium",
                        location.pathname === item.to
                          ? "border-primary-500 text-primary-500"
                          : "border-transparent text-muted-foreground hover:text-muted-foreground hover:border-gray-300"
                      )}
                    >
                      {item.name}
                    </Link>
                  </li>
                )
            )}
          </ul>

          {/* Mobile Navigation */}
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <button className="p-2 text-muted-foreground hover:text-muted-foreground">
                  <Menu className="h-6 w-6" />
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[50vh]">
                <nav className="mt-6">
                  <ul className="space-y-4">
                    {menuItems.map(
                      (item) =>
                        !item.hidden && (
                          <li key={item.name}>
                            <Link
                              to={item.to}
                              className={clsx(
                                "block py-2 px-4 text-base font-medium rounded-lg",
                                location.pathname === item.to
                                  ? "bg-primary-500 text-white"
                                  : "text-muted-foreground hover:bg-secondary hover:text-muted-foreground"
                              )}
                            >
                              {item.name}
                            </Link>
                          </li>
                        )
                    )}
                  </ul>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div
        className={clsx(
          "mx-auto min-h-[400px] max-w-7xl px-4 sm:px-6 lg:px-8 @container/profile",
          isProductsIndex ? "pt-3 pb-8 sm:pt-4" : "py-8"
        )}
      >
        <div className="flex min-w-0 flex-col @5xl/profile:flex-row">
          <div className="min-w-0 w-full bg-default text-default @5xl/profile:w-2/3">
            <Outlet context={{ user, handlePlay, currentTrackId, isPlaying }} />
          </div>

          <Sidebar user={user} />
        </div>
      </div>
    </div>
  );
}
