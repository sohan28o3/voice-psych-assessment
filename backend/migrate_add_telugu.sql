BEGIN;

ALTER TABLE questions
ADD COLUMN IF NOT EXISTS telugu_text TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'questions'
      AND column_name = 'hindi_text'
  ) THEN
    ALTER TABLE questions ALTER COLUMN hindi_text DROP NOT NULL;
  END IF;
END $$;

UPDATE questions
SET telugu_text = CASE q_order
  WHEN 1 THEN 'గత నెలలో, ఊహించని విషయం ఏదైనా జరిగినప్పుడు మీరు ఎంత తరచుగా బాధపడ్డారు?'
  WHEN 2 THEN 'గత నెలలో, మీ జీవితంలోని ముఖ్యమైన విషయాలను మీరు నియంత్రించలేకపోతున్నట్టు ఎంత తరచుగా అనిపించింది?'
  WHEN 3 THEN 'గత నెలలో, మీరు ఎంత తరచుగా ఆందోళనగా లేదా ఒత్తిడిగా అనిపించింది?'
  WHEN 4 THEN 'గత నెలలో, మీ వ్యక్తిగత సమస్యలను మీరు ఎదుర్కోగలననే నమ్మకం ఎంత తరచుగా కలిగింది?'
  WHEN 5 THEN 'గత నెలలో, విషయాలు మీకు అనుకూలంగా జరుగుతున్నాయని ఎంత తరచుగా అనిపించింది?'
  WHEN 6 THEN 'గత నెలలో, చేయాల్సిన పనులన్నింటినీ మీరు నిర్వహించలేకపోతున్నట్టు ఎంత తరచుగా అనిపించింది?'
  WHEN 7 THEN 'గత నెలలో, మీ జీవితంలోని చిరాకులను మీరు ఎంత తరచుగా నియంత్రించగలిగారు?'
  WHEN 8 THEN 'గత నెలలో, అన్నీ మీ నియంత్రణలో ఉన్నాయని ఎంత తరచుగా అనిపించింది?'
  WHEN 9 THEN 'గత నెలలో, మీ నియంత్రణకు బయట జరిగిన విషయాల వల్ల మీరు ఎంత తరచుగా కోపగించుకున్నారు?'
  WHEN 10 THEN 'గత నెలలో, సమస్యలు చాలా ఎక్కువగా పేరుకుపోయి వాటిని అధిగమించలేనట్టు ఎంత తరచుగా అనిపించింది?'
  ELSE telugu_text
END
WHERE instrument = 'PSS-10';

ALTER TABLE questions
ALTER COLUMN telugu_text SET NOT NULL;

COMMIT;
