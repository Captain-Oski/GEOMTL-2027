'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslations, useLocale } from 'next-intl';
import Container from '@/components/ui/Container';
import SectionTitle from '@/components/ui/SectionTitle';
import { partnerLevelBenefits, PARTNER_LEVELS_ORDER } from '@/data/partners';
import { Check } from '@phosphor-icons/react/dist/ssr/Check';
import { UsersThree } from '@phosphor-icons/react/dist/ssr/UsersThree';
import { Lightbulb } from '@phosphor-icons/react/dist/ssr/Lightbulb';
import { Megaphone } from '@phosphor-icons/react/dist/ssr/Megaphone';
import { ChatsCircle } from '@phosphor-icons/react/dist/ssr/ChatsCircle';
import { TrendUp } from '@phosphor-icons/react/dist/ssr/TrendUp';
import { Handshake } from '@phosphor-icons/react/dist/ssr/Handshake';
import { Presentation } from '@phosphor-icons/react/dist/ssr/Presentation';
import { Leaf } from '@phosphor-icons/react/dist/ssr/Leaf';
import { MapTrifold } from '@phosphor-icons/react/dist/ssr/MapTrifold';
import { Storefront } from '@phosphor-icons/react/dist/ssr/Storefront';
import { Microphone } from '@phosphor-icons/react/dist/ssr/Microphone';
import { Martini } from '@phosphor-icons/react/dist/ssr/Martini';
import { Television } from '@phosphor-icons/react/dist/ssr/Television';
import { IdentificationBadge } from '@phosphor-icons/react/dist/ssr/IdentificationBadge';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr/ArrowRight';
import PlanKiosques from '@/components/partners/PlanKiosques';
import ModaleReservation from '@/components/partners/ModaleReservation';
import { cn } from '@/lib/utils';
import { EVENT_CONFIG } from '@/data/config';
import type { KiosquePublic } from '@/lib/supabase/types';

// Même gabarit pour les quatre niveaux : seule la matière change. Le globe de
// la charte est recoloré en or, argent, bronze et graphite (scripts/cartes),
// et la même rampe sert au filet du haut ; l'accent, plus foncé, colore
// l'étiquette et les coches. Fond crème fixe, indépendant du thème.
const NIVEAUX_VISUELS: Record<string, { globe: string; filet: string; accent: string }> = {
  or: {
    globe: '/images/brand/cartes/or.webp',
    filet: 'linear-gradient(90deg, #8E6410, #F0CB62 40%, #D3A12C 65%, #8E6410)',
    accent: '#7A5608',
  },
  argent: {
    globe: '/images/brand/cartes/argent.webp',
    filet: 'linear-gradient(90deg, #5F6871, #D2D7DC 40%, #A2AAB2 65%, #5F6871)',
    accent: '#4F5861',
  },
  bronze: {
    globe: '/images/brand/cartes/bronze.webp',
    filet: 'linear-gradient(90deg, #74401E, #DA9E6F 40%, #B36F3F 65%, #74401E)',
    accent: '#7A4220',
  },
  exposant: {
    globe: '/images/brand/cartes/exposant.webp',
    filet: 'linear-gradient(90deg, #55544D, #BDBAB0 40%, #8F8D84 65%, #55544D)',
    accent: '#4A4944',
  },
};

// Contenu de la page Devenir partenaire. L'état des kiosques est chargé côté
// serveur (app/[locale]/devenir-partenaire/page.tsx) et passé au plan.
export default function DevenirPartenaire({ kiosques, codeProspect }: { kiosques: KiosquePublic[]; codeProspect?: string | null }) {
  const t = useTranslations('becomePartner');
  const locale = useLocale();
  const fr = locale === 'fr';
  // Un seul formulaire de demande pour la page : bouton du haut et boutons du plan
  const disponibles = kiosques.filter((k) => k.statut === 'disponible').map((k) => k.numero);
  const [formulaire, setFormulaire] = useState(false);
  const [demande, setDemande] = useState<{ kiosque: number | null; disponibles: number[] }>({ kiosque: null, disponibles });
  const ouvrirDemande = (kiosque: number | null, liste: number[]) => {
    setDemande({ kiosque, disponibles: liste });
    setFormulaire(true);
  };
  const raisonsPartenaire = fr ? [
    { Icon: UsersThree, titre: 'Participer', texte: 'Faire partie de l\'événement de référence de l\'industrie géospatiale et favoriser son développement au Québec.' },
    { Icon: Lightbulb, titre: 'Inspirer', texte: 'Faire rayonner votre expertise et connaître les perspectives d\'avenir dans le domaine.' },
    { Icon: Megaphone, titre: 'Valoriser', texte: 'Profiter d\'une visibilité potentielle auprès de 4 000 personnes intéressées aux technologies géospatiales, dont plus de 200 entreprises.' },
    { Icon: ChatsCircle, titre: 'Échanger', texte: 'Faire des rencontres enrichissantes avec des passionnés dans le salon des exposants et à la soirée réseautage.' },
  ] : [
    { Icon: UsersThree, titre: 'Participate', texte: 'Be part of the geospatial industry\'s reference event and support its development in Quebec.' },
    { Icon: Lightbulb, titre: 'Inspire', texte: 'Showcase your expertise and learn about the future of the field.' },
    { Icon: Megaphone, titre: 'Gain visibility', texte: 'Reach a potential audience of 4,000 people interested in geospatial technologies, including more than 200 companies.' },
    { Icon: ChatsCircle, titre: 'Connect', texte: 'Have meaningful conversations with enthusiasts in the exhibition hall and at the networking evening.' },
  ];

  const raisonsExposant = fr ? [
    { Icon: TrendUp, titre: 'Développement des affaires', texte: 'Élargir votre clientèle en rencontrant plus de 400 participants sur deux jours.' },
    { Icon: Megaphone, titre: 'Visibilité', texte: 'Développer votre notoriété auprès de la communauté et attirer de nouveaux talents.' },
    { Icon: Handshake, titre: 'Réseautage', texte: 'Échanger avec de futurs collaborateurs issus des nombreuses organisations géospatiales présentes.' },
    { Icon: Presentation, titre: 'Inspiration', texte: 'Présenter vos produits et services, et démontrer vos nouveautés.' },
  ] : [
    { Icon: TrendUp, titre: 'Business development', texte: 'Grow your client base by meeting more than 400 attendees over two days.' },
    { Icon: Megaphone, titre: 'Visibility', texte: 'Build your reputation in the community and attract new talent.' },
    { Icon: Handshake, titre: 'Networking', texte: 'Connect with future collaborators from the many geospatial organizations attending.' },
    { Icon: Presentation, titre: 'Inspiration', texte: 'Present your products and services, and demonstrate what\'s new.' },
  ];

  const avantages57 = fr ? [
    { Icon: Microphone, titre: 'Mot d\'accueil', texte: '5 minutes au micro pour lancer la soirée.' },
    { Icon: Martini, titre: 'Bar et bouchées dînatoires', texte: 'Un service de bar et des bouchées dînatoires seront servis aux participants.' },
    { Icon: Television, titre: 'Écrans à votre image', texte: 'Votre logo et votre vidéo en boucle dans la salle.' },
    { Icon: Megaphone, titre: '« Présenté par »', texte: 'Votre nom dans le programme, le site Web et l\'infolettre.' },
    { Icon: IdentificationBadge, titre: '2 passes complètes incluses', texte: '2 passes complètes (2 jours) pour votre équipe.' },
  ] : [
    { Icon: Microphone, titre: 'Welcome remarks', texte: '5 minutes at the mic to kick off the evening.' },
    { Icon: Martini, titre: 'Bar and hors d\'oeuvres', texte: 'Bar service and hearty hors d\'oeuvres will be served to attendees.' },
    { Icon: Television, titre: 'Screens in your image', texte: 'Your logo and video looping in the room.' },
    { Icon: Megaphone, titre: '“Presented by”', texte: 'Your name in the program, on the website and in the newsletter.' },
    { Icon: IdentificationBadge, titre: '2 full passes included', texte: '2 full passes (both days) for your team.' },
  ];

  const kiosque = fr ? [
    'Un espace de 10 pi × 10 pi au cœur du salon, là où sont servies les pauses-café',
    'Une table nappée de 6 pi et 2 chaises',
    'Wi-Fi gratuit du Centre de congrès',
    'Électricité (une prise de 15 A)',
  ] : [
    'A 10 ft × 10 ft space in the heart of the exhibition hall, where coffee breaks are served',
    'A 6 ft draped table and 2 chairs',
    'Free convention centre Wi-Fi',
    'Electricity (one 15 A outlet)',
  ];

  return (
    <div className="min-h-screen bg-geo-cream pt-20">
      <div className="page-header-2027 py-16 sm:py-20">
        <Container>
          <SectionTitle
            eyebrow={t('eyebrow')}
            title={t('title')}
            subtitle={t('subtitle')}
          />
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => ouvrirDemande(null, disponibles)}
              className="group inline-flex items-center justify-center gap-2 bg-gradient-geo-2027 px-6 py-3 text-sm font-bold text-geo-noir shadow-geo-2027 transition-opacity hover:opacity-90"
            >
              {fr ? 'Devenir partenaire' : 'Become a partner'}
              <ArrowRight size={16} weight="light" className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </div>
        </Container>
      </div>

      <ModaleReservation
        fr={fr}
        ouvert={formulaire}
        kiosqueInitial={demande.kiosque}
        kiosquesDisponibles={demande.disponibles}
        codeProspect={codeProspect}
        onFermer={() => setFormulaire(false)}
      />

      <Container className="py-12 space-y-16">
        <section>
          <h2 className="text-2xl font-bold text-geo-ink mb-8">
            {fr ? 'Pourquoi devenir partenaire?' : 'Why become a partner?'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {raisonsPartenaire.map(({ Icon, titre, texte }) => (
              <div key={titre} className="glass-2027 rounded-2xl p-6">
                <Icon size={28} weight="light" className="text-geo-ink mb-3" aria-hidden="true" />
                <h3 className="font-bold text-geo-ink mb-2">{titre}</h3>
                <p className="text-sm text-geo-ink-soft leading-relaxed">{texte}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-geo-ink mb-2">
            {fr ? 'Niveaux de partenariat' : 'Partnership Levels'}
          </h2>
          <p className="text-sm text-geo-ink-soft mb-8">
            {fr ? 'Quantités limitées : priorité aux premiers arrivés.' : 'Limited availability: first come, first served.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PARTNER_LEVELS_ORDER.map((level, index) => {
              const data = fr
                ? partnerLevelBenefits[level].fr
                : partnerLevelBenefits[level].en;

              const visuel = NIVEAUX_VISUELS[level];
              const color = visuel.accent;

              return (
                <motion.div
                  key={level}
                  className="relative h-full"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                >
                  {/* À cheval sur le bord, hors du flux : les noms des niveaux restent alignés */}
                  {level === 'or' && (
                    <span
                      className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#3A2A05] shadow-sm"
                      style={{ background: 'linear-gradient(90deg, #E2B243, #F6DC8A 50%, #E2B243)' }}
                    >
                      {fr ? 'Partenaire principal' : 'Lead partner'}
                    </span>
                  )}
                  <div
                    className={cn(
                      'relative h-full overflow-hidden rounded-2xl border bg-[#F4F3EE] p-6 pb-40',
                      level === 'or'
                        ? 'border-[#D3A12C]/70 shadow-[0_14px_40px_-16px_rgba(142,100,16,0.45)]'
                        : 'border-black/10 shadow-sm'
                    )}
                  >
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ background: visuel.filet }} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={visuel.globe}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      width={800}
                      height={489}
                      className="pointer-events-none absolute -bottom-2 -right-2 h-auto w-[80%] [mask-image:linear-gradient(to_bottom,transparent,black_35%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_35%)]"
                    />

                    <div className="relative">
                      <div className="text-xs font-bold uppercase tracking-[0.14em] mb-1" style={{ color }}>
                        {data.name}
                      </div>
                      <div className="text-3xl font-black text-geo-noir">{data.price}</div>
                      <div className="text-xs mb-4 text-[#5A5A52]">{data.capacity}</div>
                      <ul className="space-y-2">
                        {data.benefits.map((benefit, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-[#4A4A44]">
                            <Check size={14} weight="bold" color={color} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            className="mt-8 rounded-3xl p-[2px] bg-gradient-geo-2027 shadow-geo-2027"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            {/* Fond crème fixe avec le globe standard de la charte, quel que soit le thème */}
            <div className="relative overflow-hidden rounded-[22px] bg-[#F4F3EE] px-6 py-8 sm:px-10 sm:py-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/cartes/cinq-a-sept.webp"
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b lg:bg-gradient-to-r from-[#F4F3EE] from-35% via-[#F4F3EE]/60 via-55% to-transparent to-80%" />

              <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-gradient-geo-2027 px-3 py-1 text-xs font-bold uppercase tracking-wider text-geo-noir">
                      {fr ? 'À la carte' : 'À la carte'}
                    </span>
                    <span className="rounded-full border border-geo-noir/20 bg-white/50 px-3 py-1 text-xs font-semibold text-geo-noir">
                      {fr ? 'Exclusif · 1 seul partenaire' : 'Exclusive · 1 partner only'}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-3xl sm:text-4xl font-bold leading-tight text-geo-noir">
                    {fr ? 'La soirée réseautage, ' : 'The networking evening, '}
                    <span className="text-[#00735F]">{fr ? 'présentée par vous' : 'presented by you'}</span>
                  </h3>
                  <p className="mt-3 font-semibold text-geo-noir">
                    {fr ? 'Lundi 4 octobre 2027, dès 18 h' : 'Monday, October 4, 2027, from 6 pm'}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A4A44] max-w-lg">
                    {fr
                      ? 'Le moment le plus convivial du congrès : plus de 400 professionnels réunis autour d\'un verre, avec des bouchées dînatoires. Votre organisation en est l\'hôte, du premier mot au dernier toast.'
                      : 'The most convivial moment of the conference: more than 400 professionals gathered over drinks and hearty hors d\'oeuvres. Your organization is the host, from the first word to the last toast.'}
                  </p>
                  <p className="mt-6 font-display text-5xl font-black bg-gradient-to-r from-[#00735F] to-[#4F7A1E] bg-clip-text text-transparent">
                    {fr ? '2 995 $' : '$2,995'}
                  </p>
                </div>

                <ul className="grid gap-3 sm:grid-cols-2">
                  {avantages57.map(({ Icon, titre, texte }) => (
                    <li key={titre} className="rounded-2xl border border-white/70 bg-white/75 p-4 shadow-sm backdrop-blur-md sm:odd:last:col-span-2">
                      <Icon size={26} weight="light" className="text-[#00735F]" aria-hidden="true" />
                      <p className="mt-2 text-sm font-semibold text-geo-noir">{titre}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4A4A44]">{texte}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-geo-ink mb-8">
            {fr ? 'Pourquoi devenir exposant?' : 'Why become an exhibitor?'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {raisonsExposant.map(({ Icon, titre, texte }) => (
              <div key={titre} className="glass-2027 rounded-2xl p-6">
                <Icon size={28} weight="light" className="text-geo-ink mb-3" aria-hidden="true" />
                <h3 className="font-bold text-geo-ink mb-2">{titre}</h3>
                <p className="text-sm text-geo-ink-soft leading-relaxed">{texte}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="glass-2027 rounded-2xl p-6 lg:col-span-2">
              <h3 className="text-lg font-bold text-geo-ink mb-4 flex items-center gap-2">
                <Storefront size={24} weight="light" aria-hidden="true" />
                {fr ? 'Votre espace d\'exposition comprend' : 'Your exhibition space includes'}
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {kiosque.map((element) => (
                  <li key={element} className="flex items-start gap-2 text-sm text-geo-ink-soft">
                    <Check size={14} weight="light" className="mt-1 flex-shrink-0 text-geo-ink" aria-hidden="true" />
                    {element}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-geo-ink-soft mt-4">
                {fr
                  ? 'Limite de 1 espace par organisation.'
                  : 'Limit of 1 space per organization.'}
              </p>
            </div>
            <div className="glass-2027 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-geo-ink mb-3 flex items-center gap-2">
                <Leaf size={24} weight="light" aria-hidden="true" />
                {fr ? 'Environnement' : 'Environment'}
              </h3>
              <p className="text-sm text-geo-ink-soft leading-relaxed">
                {fr
                  ? 'Nous invitons partenaires et exposants à limiter les impressions papier, à privilégier le numérique et des approches durables, et à rapporter le matériel promotionnel non distribué.'
                  : 'We encourage partners and exhibitors to limit paper printing, favour digital and sustainable approaches, and take back any undistributed promotional material.'}
              </p>
            </div>
          </div>

          <div className="glass-2027 rounded-2xl p-6 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-bold text-geo-ink flex items-center gap-2">
                <MapTrifold size={24} weight="light" aria-hidden="true" />
                {fr ? 'Plan des kiosques' : 'Booth floor plan'}
              </h3>
              <span className="rounded-full border border-geo-ink/15 px-3 py-1 text-xs font-semibold text-geo-ink-soft">
                {fr ? 'Plan préliminaire' : 'Preliminary plan'}
              </span>
            </div>
            <PlanKiosques fr={fr} kiosques={kiosques} onDemande={ouvrirDemande} />
            <p className="text-xs text-geo-ink-soft mt-3">
              {fr
                ? 'L\'emplacement et le nombre de kiosques peuvent encore changer.'
                : 'Booth locations and count may still change.'}
            </p>
          </div>
          <p className="mt-8 text-center text-geo-ink-soft">
            {fr ? 'Des questions? Écrivez-nous à ' : 'Questions? Write to us at '}
            <a href={`mailto:${EVENT_CONFIG.courriels.partenariat}`} className="font-semibold text-geo-teal-dark hover:underline">
              {EVENT_CONFIG.courriels.partenariat}
            </a>
          </p>
        </section>
      </Container>
    </div>
  );
}
