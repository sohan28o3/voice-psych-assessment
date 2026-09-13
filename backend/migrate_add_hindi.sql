BEGIN;

-- Allow Hindi as a user/session language in an existing database.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_language_check;
ALTER TABLE users
  ADD CONSTRAINT users_language_check
  CHECK (language IN ('en', 'hi', 'te'));

-- Add the Hindi question text column if it is not already present.
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS hindi_text TEXT;

-- Populate Hindi PSS-10 questions without deleting existing users/responses.
UPDATE questions
SET hindi_text = CASE q_order
  WHEN 1 THEN 'पिछले महीने में, आप कितनी बार किसी अप्रत्याशित घटना के कारण परेशान हुए?'
  WHEN 2 THEN 'पिछले महीने में, आप कितनी बार महसूस करते थे कि आप अपने जीवन की महत्वपूर्ण चीज़ों को नियंत्रित नहीं कर पा रहे हैं?'
  WHEN 3 THEN 'पिछले महीने में, आप कितनी बार घबराए हुए और तनावग्रस्त महसूस करते थे?'
  WHEN 4 THEN 'पिछले महीने में, आप कितनी बार आत्मविश्वास महसूस करते थे कि आप अपनी व्यक्तिगत समस्याओं को संभाल सकते हैं?'
  WHEN 5 THEN 'पिछले महीने में, आप कितनी बार महसूस करते थे कि चीज़ें आपकी इच्छा के अनुसार हो रही हैं?'
  WHEN 6 THEN 'पिछले महीने में, आप कितनी बार पाते थे कि आपको जो कुछ करना था, उसे आप संभाल नहीं पा रहे हैं?'
  WHEN 7 THEN 'पिछले महीने में, आप कितनी बार अपने जीवन में होने वाली परेशानियों को नियंत्रित कर पाए?'
  WHEN 8 THEN 'पिछले महीने में, आप कितनी बार महसूस करते थे कि आप सबसे ऊपर हैं (सब कुछ नियंत्रण में है)?'
  WHEN 9 THEN 'पिछले महीने में, आप कितनी बार उन चीज़ों के कारण गुस्सा हुए जो आपके नियंत्रण से बाहर थीं?'
  WHEN 10 THEN 'पिछले महीने में, आप कितनी बार महसूस करते थे कि कठिनाइयाँ इतनी अधिक हैं कि आप उन्हें पार नहीं कर सकते?'
  ELSE hindi_text
END
WHERE instrument = 'PSS-10';

ALTER TABLE questions
  ALTER COLUMN hindi_text SET NOT NULL;

COMMIT;
