import { z } from 'zod'

/**
 * Règle du projet : aucune valeur numérique sans source.
 * Chaque paramètre des fichiers YAML de `config/` suit ce format.
 */

/** D'où vient la valeur. */
export const Statut = z.enum([
  'rapport', // tirée du rapport final IND1901 (Tri-Cycle)
  'norme', // tirée d'une norme ou d'un règlement (CNESST, INRS, CSA…)
  'deduite', // calculée à partir de valeurs du rapport, à valider
  'a_valider', // valeur par défaut raisonnable, à valider avec le prof
  'provisoire', // valeur temporaire en attendant les annexes
])
export type Statut = z.infer<typeof Statut>

export const Unite = z.enum([
  'm',
  'cm',
  'mm',
  'kg',
  's',
  'min',
  'h',
  'TMU',
  'm/s',
  'jours',
  'personnes',
  'unites',
  'boites/jour',
  'boites/an',
  'dB',
  'po',
  'deg',
  'boites/h',
])
export type Unite = z.infer<typeof Unite>

export const Parametre = z
  .object({
    valeur: z.number().finite(),
    unite: Unite,
    source: z.string().trim().min(3, 'Chaque valeur doit citer sa source.'),
    statut: Statut,
    note: z.string().optional(),
  })
  .strict()
export type Parametre = z.infer<typeof Parametre>

/**
 * Plage réglable par l'utilisateur (curseur dans l'interface) : bornes, valeur par
 * défaut et pas, avec une source comme toute autre valeur.
 */
export const Plage = z
  .object({
    min: z.number().finite(),
    max: z.number().finite(),
    defaut: z.number().finite(),
    pas: z.number().positive(),
    unite: Unite,
    source: z.string().trim().min(3, 'Chaque plage doit citer sa source.'),
    statut: Statut,
    note: z.string().optional(),
  })
  .strict()
  .refine((p) => p.min <= p.defaut && p.defaut <= p.max, {
    message: 'La valeur par défaut doit être entre min et max.',
  })
export type Plage = z.infer<typeof Plage>

const NomCle = z.string().regex(/^[a-z][a-zA-Z0-9]*$/)

/** Un fichier de configuration : description + paramètres et plages nommés (camelCase). */
export const FichierConfig = z
  .object({
    description: z.string().min(1),
    parametres: z.record(NomCle, Parametre).default({}),
    plages: z.record(NomCle, Plage).default({}),
  })
  .strict()
export type FichierConfig = z.infer<typeof FichierConfig>
