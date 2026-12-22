"""Assemble le rapport de la phase 3 en Word à partir de rapport.md et du tableau D5.

    python phase3/rapport/assembler_rapport.py --tests 159 [--video https://...]

Réutilise la mise en forme du rapport de la phase 2. Pour le PDF : exporter_pdf.ps1.
"""
import argparse
import re
import sys
from pathlib import Path

from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.shared import Cm, Pt
from PIL import Image

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[1]
sys.path.insert(0, str(RACINE / "phase2" / "rapport"))
from assembler_rapport import Assembleur  # noqa: E402

SORTIE = ICI / "IFT2255_Phase3_Equipe22.docx"
LARGEUR_FIGURE = 38.0  # cm : une grande page par diagramme, lisible sans zoom excessif


class Rapport(Assembleur):
    def titre(self):
        d = self.doc
        for cote in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
            setattr(d.sections[0], cote, Cm(2.2))
        for texte, taille, gras in (
            ("IFT2255 — Génie logiciel (A26) · Projet, phase 3", 12, False),
            ("Implémentation de la plateforme de planification des études", 20, True),
            ("Équipe 22 : Nada Chiki (20261599), Ismail Mohib (20274803), Hamza Khalil (20259237), Mohamed Driss (20205703)", 10, False),
            ("Enseignant : Louis-Edouard Lafontant · Remis le 23 décembre 2026", 10, False),
        ):
            p = d.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_after = Pt(4)
            r = p.add_run(texte)
            r.font.size, r.bold = Pt(taille), gras

    def page(self, largeur, hauteur):
        s = self.doc.add_section(WD_SECTION.NEW_PAGE)
        s.page_width, s.page_height = Cm(largeur), Cm(hauteur)

    def grande_figure(self, chemin, legende, derniere):
        larg_px, haut_px = Image.open(RACINE / chemin).size
        haut = LARGEUR_FIGURE * haut_px / larg_px
        self.page(LARGEUR_FIGURE + 4.6, haut + 7)
        self.num_figure += 1
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        r = p.add_run(f"Figure {self.num_figure} — {legende}")
        r.bold, r.font.size = True, Pt(16)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(str(RACINE / chemin), width=Cm(LARGEUR_FIGURE))
        if derniere:
            self.page(21.59, 27.94)

    def texte(self, contenu):
        if contenu.strip():
            tmp = ICI / "_morceau.md"
            tmp.write_text(contenu, encoding="utf-8")
            try:
                self.fichier(tmp)
            finally:
                tmp.unlink()


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--tests", required=True)
    a.add_argument("--video", default="à ajouter")
    a = a.parse_args()
    source = (ICI / "rapport.md").read_text(encoding="utf-8")
    source = source.replace("NB_TESTS", a.tests).replace("LIEN_VIDEO", a.video)
    d5 = (ICI.parent / "D5_tableau_des_ecarts.md").read_text(encoding="utf-8")
    d5 = d5.split("\n", 3)[3].replace("## Classes", "**Classes").replace("de séquence\n", "de séquence.**\n", 1)
    d5 = d5.replace("`phase2/diagrammes/B2-Classes_Phase3.png`", "figure 2")
    source = source.replace("<!-- INCLURE_D5 -->", d5)
    r = Rapport()
    r.titre()
    morceaux = re.split(r"<!-- FIGURE (.+?) \| (.+?) -->", source)
    for i in range(0, len(morceaux), 3):
        r.texte(morceaux[i])
        if i + 2 < len(morceaux):
            suite = morceaux[i + 3] if i + 3 < len(morceaux) else ""
            r.grande_figure(morceaux[i + 1], morceaux[i + 2], bool(suite.strip()))
    for table in r.doc.tables:  # une rangée ne se coupe pas entre deux pages
        for rangee in table.rows:
            rangee._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    r.doc.save(SORTIE)
    print(f"Rapport écrit : {SORTIE}")


if __name__ == "__main__":
    main()
