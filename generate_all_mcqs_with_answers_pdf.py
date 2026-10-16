import json
import os
import shutil
import sys
import html
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable, Preformatted
)
from reportlab.pdfgen import canvas

sys.stdout.reconfigure(encoding='utf-8')

mcqs_file = "src/data/mcqs.json"
output_local = "Java_OOPs_Exam_MCQs_With_Answers.pdf"
output_desktop = r"C:\Users\Kishan\Desktop\Java_OOPs_Exam_MCQs_With_Answers.pdf"
output_arena = r"C:\Users\Kishan\Desktop\Java-OOPs-Practice-Arena\Java_OOPs_Exam_MCQs_With_Answers.pdf"
output_artifact = r"C:\Users\Kishan\.gemini\antigravity\brain\f1b45da4-7614-47be-be58-5446d710e185\Java_OOPs_Exam_MCQs_With_Answers.pdf"

with open(mcqs_file, "r", encoding="utf-8") as f:
    mcqs = json.load(f)

print(f"Loaded {len(mcqs)} MCQs.")

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        if self._pageNumber > 1:
            self.drawString(36, 808, "Java OOPs & Core Java - Complete 135 Exam MCQs with Verified Answer Key")
            self.drawRightString(559, 808, "Section A: Multiple Choice Questions")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 802, 559, 802)
            
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 32, 559, 32)
        
        self.setFont("Helvetica", 8)
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(559, 20, page_str)
        self.drawString(36, 20, "Confidential - For Student Exam Preparation Only • Chitkara University / Campus Assessments")
        self.restoreState()

doc = SimpleDocTemplate(
    output_local,
    pagesize=A4,
    leftMargin=36,
    rightMargin=36,
    topMargin=46,
    bottomMargin=46
)

styles = getSampleStyleSheet()

cover_title_style = ParagraphStyle(
    'CoverTitle',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=24,
    leading=30,
    textColor=colors.HexColor('#0f172a'),
    alignment=1,
    spaceAfter=6
)

cover_subtitle_style = ParagraphStyle(
    'CoverSubtitle',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=12,
    leading=16,
    textColor=colors.HexColor('#475569'),
    alignment=1,
    spaceAfter=15
)

q_header_id_style = ParagraphStyle(
    'QHeaderID',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=11,
    leading=14,
    textColor=colors.HexColor('#ffffff')
)

q_header_topic_style = ParagraphStyle(
    'QHeaderTopic',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=12,
    textColor=colors.HexColor('#cbd5e1'),
    alignment=2
)

q_text_style = ParagraphStyle(
    'QText',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=10,
    leading=14,
    textColor=colors.HexColor('#1e293b'),
    spaceAfter=4
)

opt_text_style = ParagraphStyle(
    'OptText',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=13,
    textColor=colors.HexColor('#334155'),
    spaceAfter=2
)

ans_box_style = ParagraphStyle(
    'AnsBox',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=9.5,
    leading=13,
    textColor=colors.HexColor('#15803d'),
    spaceAfter=2
)

exp_text_style = ParagraphStyle(
    'ExpText',
    parent=styles['Normal'],
    fontName='Helvetica-Oblique',
    fontSize=8.5,
    leading=12,
    textColor=colors.HexColor('#475569')
)

story = []

# Title Section
story.append(Spacer(1, 10))
story.append(Paragraph("Java OOPs & Core Java Exam MCQs", cover_title_style))
story.append(Paragraph("Complete Question Bank (All 135 MCQs) with Verified Correct Answers & Explanations", cover_subtitle_style))

# Quick summary bar
summary_table_data = [
    [
        Paragraph("<b>Total Questions:</b> 135 MCQs", ParagraphStyle('Sum', parent=styles['Normal'], fontSize=9, textColor=colors.HexColor('#1e293b'))),
        Paragraph("<b>Topics:</b> OOPs, Inheritance, Exceptions, Collections, Strings", ParagraphStyle('Sum', parent=styles['Normal'], fontSize=9, textColor=colors.HexColor('#1e293b'))),
        Paragraph("<b>Target:</b> Exam POV / Campus Assessments", ParagraphStyle('Sum', parent=styles['Normal'], fontSize=9, textColor=colors.HexColor('#1e293b')))
    ]
]
summary_table = Table(summary_table_data, colWidths=[160, 210, 153])
summary_table.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
    ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ('TOPPADDING', (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING', (0,0), (-1,-1), 10),
    ('RIGHTPADDING', (0,0), (-1,-1), 10),
]))
story.append(summary_table)
story.append(Spacer(1, 14))

letters = ['a', 'b', 'c', 'd', 'e', 'f']

for idx, mcq in enumerate(mcqs, 1):
    q_elements = []
    
    topic = mcq.get('topic', 'Core Java')
    q_text = html.escape(mcq.get('question', '').strip())
    code_snippet = mcq.get('code', '').strip()
    options = mcq.get('options', [])
    answer_idx = mcq.get('answerIndex', 0)
    explanation = html.escape(mcq.get('explanation', '').strip())
    
    # Question Header Bar
    header_data = [
        [
            Paragraph(f"Q{idx}. Multiple Choice Question", q_header_id_style),
            Paragraph(f"Topic: <b>{html.escape(topic)}</b>", q_header_topic_style)
        ]
    ]
    header_table = Table(header_data, colWidths=[320, 203])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#1e293b')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    q_elements.append(header_table)
    
    content_flowables = []
    content_flowables.append(Spacer(1, 4))
    content_flowables.append(Paragraph(q_text, q_text_style))
    
    if code_snippet:
        content_flowables.append(Spacer(1, 3))
        # Monospace code block
        code_lines = html.escape(code_snippet)
        code_style = ParagraphStyle(
            'CodeStyle',
            parent=styles['Normal'],
            fontName='Courier',
            fontSize=8,
            leading=11,
            textColor=colors.HexColor('#0f172a'),
            backColor=colors.HexColor('#f8fafc'),
            borderColor=colors.HexColor('#e2e8f0'),
            borderWidth=0.5,
            borderPadding=6,
            spaceAfter=4
        )
        content_flowables.append(Paragraph(code_lines.replace('\n', '<br/>'), code_style))
        content_flowables.append(Spacer(1, 3))
        
    # Options
    for opt_i, opt in enumerate(options):
        let = letters[opt_i] if opt_i < len(letters) else f"{opt_i+1}"
        is_correct = (opt_i == answer_idx)
        opt_escaped = html.escape(str(opt).strip())
        
        prefix = f"<b>{let}.</b> "
        content_flowables.append(Paragraph(prefix + opt_escaped, opt_text_style))
        
    # Correct Answer Block
    content_flowables.append(Spacer(1, 4))
    correct_letter = letters[answer_idx] if answer_idx < len(letters) else str(answer_idx+1)
    correct_text = html.escape(str(options[answer_idx]).strip()) if answer_idx < len(options) else ""
    
    ans_html = f"<b>Answer :</b> <font color='#16a34a'>{correct_letter}. {correct_text}</font>"
    content_flowables.append(Paragraph(ans_html, ans_box_style))
    
    if explanation:
        exp_html = f"<b>Explanation:</b> {explanation}"
        content_flowables.append(Paragraph(exp_html, exp_text_style))
        
    content_flowables.append(Spacer(1, 4))
    
    # Outer box around question content
    body_table = Table([[content_flowables]], colWidths=[523])
    body_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#ffffff')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    q_elements.append(body_table)
    q_elements.append(Spacer(1, 9))
    
    story.append(KeepTogether(q_elements))

doc.build(story, canvasmaker=NumberedCanvas)
print(f"SUCCESS: Generated {output_local}")

# Sync to Desktop and artifact directory
shutil.copyfile(output_local, output_desktop)
print(f"SUCCESS: Synced to {output_desktop}")
shutil.copyfile(output_local, output_arena)
print(f"SUCCESS: Synced to {output_arena}")
shutil.copyfile(output_local, output_artifact)
print(f"SUCCESS: Synced to {output_artifact}")
