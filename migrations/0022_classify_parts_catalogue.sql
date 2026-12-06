-- Classify the initial Wellington catalogue so the category filters are useful from launch.
UPDATE looters_auto_parts SET category = CASE
 WHEN title ILIKE ANY(ARRAY['%headlight%','%taillight%','%lamp%','%indicator%','%fog light%']) THEN 'Lighting'
 WHEN title ILIKE ANY(ARRAY['%mirror%','%window glass%','%door glass%','%windscreen%','%quarter glass%']) THEN 'Glass & Mirrors'
 WHEN title ILIKE ANY(ARRAY['%window regulator%','%window switch%','%wiper%','%switch%','%ignition%','%alternator%','%starter%','%sensor%','%wiring%']) THEN 'Electrical'
 WHEN title ILIKE ANY(ARRAY['%seat belt%','%airbag%','%srs%']) THEN 'Safety'
 WHEN title ILIKE ANY(ARRAY['%bumper%','%door%','%bonnet%','%hood%','%guard%','%fender%','%tailgate%','%grille%','%spoiler%','%quarter panel%']) THEN 'Body & Exterior'
 WHEN title ILIKE ANY(ARRAY['%seat%','%dashboard%','%dash%','%console%','%steering column shroud%','%trim%','%carpet%']) THEN 'Interior'
 WHEN title ILIKE ANY(ARRAY['%brake%','%caliper%','%rotor%','%disc%']) THEN 'Brakes'
 WHEN title ILIKE ANY(ARRAY['%engine%','%gearbox%','%transmission%','%differential%','%turbo%','%radiator%','%coolant%','%water pump%']) THEN 'Engine & Drivetrain'
 WHEN title ILIKE ANY(ARRAY['%suspension%','%strut%','%shock%','%control arm%','%steering rack%','%cv joint%']) THEN 'Steering & Suspension'
 WHEN title ILIKE ANY(ARRAY['%wheel%','%tyre%','%tire%','%rim%']) THEN 'Wheels & Tyres'
 ELSE COALESCE(NULLIF(category,''),'Other') END
WHERE category IS NULL OR category='Other';
UPDATE looters_auto_parts SET source_region='New Zealand' WHERE source_region IS NULL OR source_region='';
