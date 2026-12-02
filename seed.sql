-- Dados iniciais. Execute depois do schema.sql:
--   wrangler d1 execute furo_humanizado_db --file=./seed.sql
--
-- Usuario administrador inicial:
--   e-mail: admin@seunegocio.com
--   senha:  trocar123
-- TROQUE A SENHA assim que entrar pela primeira vez (tela de Login > Minha conta).

INSERT INTO users (name, email, password_hash, password_salt, role)
VALUES (
  'Administradora',
  'admin@seunegocio.com',
  'cbad4b3fbd4b90e3420a459efc925b0a5458ac0cb0a1bdaeae3359bd9ed1d931',
  '3a9855c744141d881a1aed7dfceb8ee3',
  'admin'
);

INSERT INTO services (name, category, description, duration_min, price_cents, healing_time, care_instructions, active) VALUES
('Lóbulo', 'Orelha', 'Furo clássico no lóbulo da orelha, com joia de titânio hipoalergênico.', 20, 12000, '6 a 8 semanas', 'Limpar 2x ao dia com soro fisiológico. Evitar trocar a joia antes da cicatrização completa.', 1),
('Hélix', 'Orelha', 'Furo na cartilagem superior da orelha (hélix).', 30, 18000, '3 a 6 meses', 'Limpar com soro fisiológico. Evitar dormir pressionando o local nos primeiros meses.', 1),
('Cartilagem (Tragus/Daith)', 'Orelha', 'Furo em regiões de cartilagem mais delicada, como tragus ou daith.', 30, 20000, '4 a 9 meses', 'Higienizar diariamente. Evitar fones de ouvido até a cicatrização.', 1),
('Nostril', 'Nariz', 'Furo lateral na asa do nariz.', 25, 15000, '2 a 4 meses', 'Não girar a joia nas primeiras semanas. Limpar com soro fisiológico.', 1),
('Septo', 'Nariz', 'Furo na parte carnuda do septo nasal.', 25, 17000, '6 a 8 semanas', 'Evitar manusear excessivamente. Higienizar 2x ao dia.', 1),
('Microdermal', 'Corpo', 'Fixação de microdermal em áreas planas do corpo, sob avaliação prévia.', 40, 25000, '2 a 3 meses', 'Evitar atrito com roupas e produtos na área nos primeiros dias.', 1),
('Reavaliação / Retorno', 'Acompanhamento', 'Consulta de retorno para avaliar a cicatrização e tirar dúvidas sobre os cuidados.', 15, 0, NULL, 'Traga o piercing limpo. Evite remover a joia antes da consulta.', 1);

INSERT INTO inventory_items (name, category, quantity, min_quantity, unit) VALUES
('Agulha descartável 14G', 'Descartáveis', 40, 15, 'un'),
('Agulha descartável 16G', 'Descartáveis', 35, 15, 'un'),
('Joia titânio - bolinha', 'Joias', 60, 20, 'un'),
('Soro fisiológico', 'Antissépticos', 18, 6, 'frasco'),
('Clorexidina', 'Antissépticos', 10, 4, 'frasco'),
('Luvas de procedimento (caixa)', 'Descartáveis', 8, 3, 'caixa');

INSERT INTO reviews (patient_name, service_id, rating, comment, approved) VALUES
('Marina S.', 1, 5, 'Super cuidadosa e explicou tudo antes de furar. Recomendo demais!', 1),
('Júlia T.', 2, 5, 'Processo bem mais tranquilo do que eu esperava, ambiente limpo e acolhedor.', 1);
