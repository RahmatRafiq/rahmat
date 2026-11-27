/**
 * Colours for places that cannot read CSS variables: the social preview
 * image (rendered on the server), the web manifest, and the particle field's
 * fallback before styles load. Keep in step with the palette in
 * src/app/globals.css (:root), which is the source for everything else.
 */
export const palette = {
    ink: '#060311',
    ink3: '#0d0a24',
    paper: '#f3f1fb',
    mist: '#a3a1c2',
    indigo: '#6c5cf5',
    periwinkle: '#8b9cff',
    seaglass: '#72e6cf',
} as const;
