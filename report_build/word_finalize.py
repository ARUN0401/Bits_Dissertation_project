"""Open the report in Word, update all fields (TOC, LoF, LoT, SEQ), save, export PDF, report page count."""
import os, win32com.client as win32

DOCX = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "AI_Shopieee_Dissertation_Report.docx"))
PDF = os.path.splitext(DOCX)[0] + ".pdf"

word = win32.Dispatch("Word.Application")
word.Visible = False
word.DisplayAlerts = False
doc = word.Documents.Open(DOCX)
try:
    # Update all fields including those in TOC / headers / footers
    for _ in range(2):
        doc.Fields.Update()
        for story in doc.StoryRanges:
            story.Fields.Update()
        if doc.TablesOfContents.Count:
            for i in range(1, doc.TablesOfContents.Count + 1):
                doc.TablesOfContents(i).Update()
        for i in range(1, doc.TablesOfFigures.Count + 1):
            doc.TablesOfFigures(i).Update()
    doc.Repaginate()
    pages = doc.ComputeStatistics(2)  # wdStatisticPages
    words = doc.ComputeStatistics(0)  # wdStatisticWords
    print("PAGES:", pages)
    print("WORDS:", words)
    doc.Save()
    doc.SaveAs(PDF, FileFormat=17)  # wdFormatPDF
    print("PDF:", PDF)
finally:
    doc.Close(SaveChanges=True)
    word.Quit()
