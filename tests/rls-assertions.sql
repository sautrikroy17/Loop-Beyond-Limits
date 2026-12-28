INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
INSERT INTO public.liked_songs(user_id, track_id, track_data) VALUES ('00000000-0000-0000-0000-000000000001','a','{}'), ('00000000-0000-0000-0000-000000000002','b','{}');
INSERT INTO public.saved_albums(user_id, album_id, album_data) VALUES ('00000000-0000-0000-0000-000000000001','a','{}'), ('00000000-0000-0000-0000-000000000002','b','{}');
INSERT INTO public.playlists(id,user_id,name) VALUES ('playlist-a','00000000-0000-0000-0000-000000000001','A'), ('playlist-b','00000000-0000-0000-0000-000000000002','B');
INSERT INTO public.playlist_tracks(playlist_id,track_id,track_data) VALUES ('playlist-a','a','{}'), ('playlist-b','b','{}');
INSERT INTO public.user_profiles(id,display_name) VALUES ('00000000-0000-0000-0000-000000000001','A'), ('00000000-0000-0000-0000-000000000002','B');
INSERT INTO public.recently_played(user_id,track_id,track_data) VALUES ('00000000-0000-0000-0000-000000000001','a','{}'), ('00000000-0000-0000-0000-000000000002','b','{}');
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, anon;
CREATE FUNCTION public.assert_equal(actual bigint, expected bigint, description text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF actual <> expected THEN RAISE EXCEPTION '%: expected %, got %',description,expected,actual; END IF;
  RAISE NOTICE 'PASS: %', description;
END;
$$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
SELECT public.assert_equal((SELECT COUNT(*) FROM liked_songs WHERE track_id='a'),1,'read own liked song');
SELECT public.assert_equal((SELECT COUNT(*) FROM liked_songs WHERE track_id='b'),0,'hide other liked song');
SELECT public.assert_equal((SELECT COUNT(*) FROM saved_albums),1,'isolate saved albums');
SELECT public.assert_equal((SELECT COUNT(*) FROM playlists),1,'isolate playlists');
SELECT public.assert_equal((SELECT COUNT(*) FROM playlist_tracks),1,'isolate playlist tracks through parent ownership');
SELECT public.assert_equal((SELECT COUNT(*) FROM user_profiles),1,'isolate profiles');
SELECT public.assert_equal((SELECT COUNT(*) FROM recently_played),1,'isolate recent plays');
WITH changed AS (UPDATE playlists SET name='tampered' WHERE id='playlist-b' RETURNING id)
SELECT public.assert_equal((SELECT COUNT(*) FROM changed),0,'cannot update other playlist');
WITH changed AS (DELETE FROM playlist_tracks WHERE playlist_id='playlist-b' RETURNING id)
SELECT public.assert_equal((SELECT COUNT(*) FROM changed),0,'cannot delete other playlist track');
DO $$ BEGIN
  BEGIN
    INSERT INTO liked_songs(user_id,track_id,track_data) VALUES ('00000000-0000-0000-0000-000000000002','forged','{}');
    RAISE EXCEPTION 'foreign user insert unexpectedly allowed';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: foreign user insert is forbidden'; END;
  BEGIN
    INSERT INTO playlist_tracks(playlist_id,track_id,track_data) VALUES ('playlist-b','forged','{}');
    RAISE EXCEPTION 'foreign playlist insert unexpectedly allowed';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'PASS: foreign playlist insert is forbidden'; END;
END $$;
INSERT INTO liked_songs(user_id,track_id,track_data) VALUES ('00000000-0000-0000-0000-000000000001','own','{}');
SELECT public.assert_equal((SELECT COUNT(*) FROM liked_songs),2,'own insert succeeds');
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
SELECT public.assert_equal((SELECT COUNT(*) FROM liked_songs),0,'anonymous liked songs hidden');
SELECT public.assert_equal((SELECT COUNT(*) FROM saved_albums),0,'anonymous albums hidden');
SELECT public.assert_equal((SELECT COUNT(*) FROM playlists),0,'anonymous playlists hidden');
SELECT public.assert_equal((SELECT COUNT(*) FROM playlist_tracks),0,'anonymous tracks hidden');
SELECT public.assert_equal((SELECT COUNT(*) FROM user_profiles),0,'anonymous profiles hidden');
SELECT public.assert_equal((SELECT COUNT(*) FROM recently_played),0,'anonymous recent plays hidden');
ROLLBACK;
