-- La fonction peut maintenant attendre jusqu'à une minute l'heure exacte d'un drop :
-- on laisse 2 minutes à l'appel au lieu des 5 secondes par défaut.
SELECT cron.unschedule('emerelys-check-drops')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'emerelys-check-drops');

SELECT cron.schedule(
  'emerelys-check-drops',
  '* * * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://tahouawiowhzoswwpfwo.supabase.co/functions/v1/notify-new-product?action=check-drops',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.drops_cron_config WHERE id = 1)
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $cron$
);
