package com.offlineresume.pro

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.nio.charset.StandardCharsets
import java.util.zip.ZipInputStream
import javax.xml.parsers.DocumentBuilderFactory

class ResumeEngineTest {
    private val samplePhotoB64 =
        "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
    private val sampleSigB64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

    private fun buildJson(templateStyle: String): String = """
        {
          "id": "res_1",
          "profileTitle": "Dr. Rajesh Kumar Verma - Principal",
          "rolePresetId": "school_principal",
          "templateStyle": "$templateStyle",
          "accentColorHex": "#1B365D",
          "fullName": "Dr. Rajesh Kumar Verma & Associates <Test>",
          "postAppliedFor": "School Principal",
          "tagline": "M.Sc., M.Ed., Ph.D. • 16+ Yrs Leadership",
          "phone": "+91 98110 45678",
          "email": "rajesh@example.com",
          "cityState": "New Delhi, India",
          "fullAddress": "Dwarka Sector 14, New Delhi",
          "linkedInOrWebsite": "linkedin.com/in/rajesh",
          "photoBase64": "$samplePhotoB64",
          "showPhoto": true,
          "photoShape": "rectangle",
          "subjectsOrDomainFocus": "CBSE Senior Secondary • NEP 2020",
          "careerObjective": "Visionary Principal with 16+ years ensuring 100% \"Board Results\" & academic excellence.",
          "experiences": [
            {
              "id": "e1",
              "jobTitle": "Principal",
              "organization": "St. Xavier Public School",
              "location": "New Delhi",
              "startDate": "Apr 2020",
              "endDate": "Present",
              "bullets": ["Managed 2,400+ students & 95 faculty."]
            }
          ],
          "education": [
            {
              "id": "ed1",
              "degree": "Ph.D. in Education",
              "institution": "Jamia Millia Islamia",
              "boardOrUniversity": "Central University",
              "year": "2018",
              "scoreOrDivision": "Awarded"
            }
          ],
          "skills": ["Academic Leadership", "CBSE SQAA", "NEP 2020"],
          "achievements": ["Best Academic Excellence Award 2024"],
          "certifications": ["CBSE Principal SQAA Mentor"],
          "personalDetails": {
            "showPersonalDetails": true,
            "dateOfBirth": "14 Aug 1983",
            "gender": "Male",
            "nationality": "Indian",
            "maritalStatus": "Married",
            "languagesKnown": "English, Hindi",
            "fatherOrSpouseName": "Shri S. P. Verma"
          },
          "showDeclaration": true,
          "declarationText": "I hereby declare that all information is true.",
          "showDateAndPlace": true,
          "resumeDate": "27 Dec 2026",
          "resumePlace": "New Delhi",
          "signatureName": "Dr. Rajesh Kumar Verma",
          "signatureBase64": "$sampleSigB64"
        }
    """.trimIndent()

    @Test
    fun allEightTemplatesGenerateValidA4DocxWithPhotoDateAndPlace() {
        val styles = listOf(
            "academicExecutive",
            "classicFormal",
            "modernCorporate",
            "twoColumnSidebar",
            "minimalistLeader",
            "educatorTable",
            "corporateAccent",
            "comprehensiveBio",
        )
        val xmlFactory = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
        }

        for (style in styles) {
            val model = ResumeModel.fromJson(buildJson(style))
            assertEquals(style, model.templateStyle)
            assertNotNull(ResumeModel.decodeBase64(model.photoBase64))

            val bytes = NativeDocxGenerator.generate(model)
            assertTrue("DOCX bytes should not be empty for $style", bytes.size > 3000)

            val entries = mutableMapOf<String, ByteArray>()
            ZipInputStream(ByteArrayInputStream(bytes)).use { zis ->
                var entry = zis.nextEntry
                while (entry != null) {
                    entries[entry.name] = zis.readBytes()
                    entry = zis.nextEntry
                }
            }

            assertTrue(entries.containsKey("[Content_Types].xml"))
            assertTrue(entries.containsKey("_rels/.rels"))
            assertTrue(entries.containsKey("word/_rels/document.xml.rels"))
            assertTrue(entries.containsKey("word/styles.xml"))
            assertTrue(entries.containsKey("word/document.xml"))
            assertTrue(entries.containsKey("word/media/photo.jpg"))
            assertTrue(entries.containsKey("word/media/signature.png"))

            for ((name, content) in entries) {
                if (name.endsWith(".xml") || name.endsWith(".rels")) {
                    val doc = xmlFactory.newDocumentBuilder().parse(ByteArrayInputStream(content))
                    assertNotNull("XML parsed cleanly for $name ($style)", doc)
                }
            }

            val docXml = String(entries["word/document.xml"]!!, StandardCharsets.UTF_8)
            assertTrue(docXml.contains("""w:w="11906""""))
            assertTrue(docXml.contains("""w:h="16838""""))
            assertTrue(docXml.contains("27 Dec 2026"))
            assertTrue(docXml.contains("New Delhi"))
            assertTrue(docXml.contains("DECLARATION"))
            assertTrue(docXml.lowercase().contains("&amp; associates &lt;test&gt;"))
        }
    }
}
