package com.offlineresume.pro

import java.io.ByteArrayOutputStream
import java.nio.charset.StandardCharsets
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

object NativeDocxGenerator {
    private const val A4_WIDTH_TWIPS = 11906
    private const val A4_HEIGHT_TWIPS = 16838
    private const val MARGIN_TWIPS = 720
    private const val CONTENT_WIDTH_TWIPS = A4_WIDTH_TWIPS - (MARGIN_TWIPS * 2)

    fun generate(data: ResumeModel): ByteArray {
        val accentHex = data.accentColorHex
        val softTintHex = tintHex(accentHex, 0.91)
        val midTintHex = tintHex(accentHex, 0.72)
        val fontName = if (data.useSerifFont) "Times New Roman" else "Calibri"

        val photoBytes =
            if (data.showPhoto) ResumeModel.decodeBase64(data.photoBase64) else null
        val sigBytes = ResumeModel.decodeBase64(data.signatureBase64)

        val rels = mutableListOf(
            """<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>""",
        )
        var photoRelId: String? = null
        var sigRelId: String? = null
        var nextRel = 2

        if (photoBytes != null) {
            photoRelId = "rId$nextRel"
            nextRel++
            rels.add(
                """<Relationship Id="$photoRelId" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/photo.jpg"/>""",
            )
        }
        if (sigBytes != null) {
            sigRelId = "rId$nextRel"
            nextRel++
            rels.add(
                """<Relationship Id="$sigRelId" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/signature.png"/>""",
            )
        }

        val bodyXml = if (data.templateStyle == "twoColumnSidebar") {
            buildTwoColumnBody(
                data = data,
                accentHex = accentHex,
                softTintHex = softTintHex,
                midTintHex = midTintHex,
                fontName = fontName,
                photoRelId = photoRelId,
                sigRelId = sigRelId,
            )
        } else {
            buildSingleColumnBody(
                data = data,
                accentHex = accentHex,
                softTintHex = softTintHex,
                midTintHex = midTintHex,
                fontName = fontName,
                photoRelId = photoRelId,
                sigRelId = sigRelId,
            )
        }

        val documentXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas"
 xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
 xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
 xmlns:v="urn:schemas-microsoft-com:vml"
 xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"
 xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
 xmlns:w10="urn:schemas-microsoft-com:office:word"
 xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
 xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"
 xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"
 xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk"
 xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml"
 xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
 xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
 xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
 mc:Ignorable="w14 wp14">
  <w:body>
    $bodyXml
    <w:sectPr>
      <w:pgSz w:w="$A4_WIDTH_TWIPS" w:h="$A4_HEIGHT_TWIPS"/>
      <w:pgMar w:top="$MARGIN_TWIPS" w:right="$MARGIN_TWIPS" w:bottom="$MARGIN_TWIPS" w:left="$MARGIN_TWIPS" w:header="432" w:footer="432" w:gutter="0"/>
      <w:cols w:space="720"/>
      <w:docGrid w:linePitch="360"/>
    </w:sectPr>
  </w:body>
</w:document>"""

        val stylesXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="$fontName" w:hAnsi="$fontName" w:cs="$fontName"/>
        <w:sz w:val="20"/>
        <w:szCs w:val="20"/>
        <w:color w:val="1F242B"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="60" w:line="260" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>"""

        val contentTypesXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

        val rootRelsXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

        val docRelsXml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.joinToString("\n  ")}
</Relationships>"""

        val baos = ByteArrayOutputStream()
        ZipOutputStream(baos).use { zos ->
            putUtf8(zos, "[Content_Types].xml", contentTypesXml)
            putUtf8(zos, "_rels/.rels", rootRelsXml)
            putUtf8(zos, "word/_rels/document.xml.rels", docRelsXml)
            putUtf8(zos, "word/styles.xml", stylesXml)
            putUtf8(zos, "word/document.xml", documentXml)
            if (photoBytes != null) {
                putBytes(zos, "word/media/photo.jpg", photoBytes)
            }
            if (sigBytes != null) {
                putBytes(zos, "word/media/signature.png", sigBytes)
            }
        }
        return baos.toByteArray()
    }

    private fun putUtf8(zos: ZipOutputStream, name: String, content: String) {
        putBytes(zos, name, content.toByteArray(StandardCharsets.UTF_8))
    }

    private fun putBytes(zos: ZipOutputStream, name: String, bytes: ByteArray) {
        zos.putNextEntry(ZipEntry(name))
        zos.write(bytes)
        zos.closeEntry()
    }

    private fun buildSingleColumnBody(
        data: ResumeModel,
        accentHex: String,
        softTintHex: String,
        midTintHex: String,
        fontName: String,
        photoRelId: String?,
        sigRelId: String?,
    ): String {
        val sb = StringBuilder()
        val style = data.templateStyle
        val headerShading = if (style == "academicExecutive" || style == "corporateAccent") {
            softTintHex
        } else {
            null
        }

        val photoColW = 1900
        val infoColW = CONTENT_WIDTH_TWIPS - photoColW
        val leftInfo = StringBuilder()

        if (style == "classicFormal" || style == "comprehensiveBio") {
            leftInfo.append(
                para(
                    if (style == "comprehensiveBio") "CURRICULUM VITAE" else "RESUME",
                    bold = true,
                    sizeHalfPt = 18,
                    colorHex = accentHex,
                    spaceAfter = 40,
                ),
            )
        }

        leftInfo.append(
            para(
                data.fullName.trim().ifEmpty { "Candidate Name" },
                bold = true,
                sizeHalfPt = 38,
                colorHex = accentHex,
                fontName = fontName,
                spaceAfter = 40,
            ),
        )

        if (data.postAppliedFor.trim().isNotEmpty()) {
            leftInfo.append(
                para(
                    "Application for the Post of: ${data.postAppliedFor.trim()}",
                    bold = true,
                    sizeHalfPt = 21,
                    colorHex = "1F242B",
                    spaceAfter = 30,
                ),
            )
        }

        if (data.tagline.trim().isNotEmpty()) {
            leftInfo.append(
                para(
                    data.tagline.trim(),
                    italic = true,
                    sizeHalfPt = 18,
                    colorHex = "525D6A",
                    spaceAfter = 60,
                ),
            )
        }

        val contacts = listOfNotNull(
            data.phone.trim().takeIf { it.isNotEmpty() }?.let { "Ph: $it" },
            data.email.trim().takeIf { it.isNotEmpty() },
            data.cityState.trim().takeIf { it.isNotEmpty() },
            data.linkedInOrWebsite.trim().takeIf { it.isNotEmpty() },
        )
        if (contacts.isNotEmpty()) {
            leftInfo.append(
                para(
                    contacts.joinToString("  |  "),
                    sizeHalfPt = 18,
                    colorHex = "1F242B",
                    spaceAfter = 30,
                ),
            )
        }
        if (data.fullAddress.trim().isNotEmpty()) {
            leftInfo.append(
                para(
                    "Address: ${data.fullAddress.trim()}",
                    sizeHalfPt = 17,
                    colorHex = "525D6A",
                    spaceAfter = 20,
                ),
            )
        }

        val headerLeftW = if (data.showPhoto) infoColW else CONTENT_WIDTH_TWIPS
        val shadeTag = if (headerShading != null) {
            """<w:shd w:val="clear" w:color="auto" w:fill="$headerShading"/>"""
        } else {
            ""
        }
        val rightPhotoCell = if (data.showPhoto) {
            val photoContent = photoCellContent(photoRelId, accentHex, softTintHex, false)
            """
            <w:tc>
              <w:tcPr>
                <w:tcW w:w="$photoColW" w:type="dxa"/>
                <w:vAlign w:val="center"/>
                $shadeTag
              </w:tcPr>
              $photoContent
            </w:tc>
            """
        } else {
            ""
        }

        sb.append(
            """
            <w:tbl>
              <w:tblPr>
                <w:tblW w:w="$CONTENT_WIDTH_TWIPS" w:type="dxa"/>
                <w:tblBorders>
                  <w:top w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
                  <w:insideH w:val="none"/><w:insideV w:val="none"/>
                  <w:bottom w:val="single" w:sz="12" w:space="0" w:color="$accentHex"/>
                </w:tblBorders>
                <w:tblCellMar>
                  <w:top w:w="100" w:type="dxa"/>
                  <w:left w:w="100" w:type="dxa"/>
                  <w:bottom w:w="120" w:type="dxa"/>
                  <w:right w:w="100" w:type="dxa"/>
                </w:tblCellMar>
              </w:tblPr>
              <w:tr>
                <w:tc>
                  <w:tcPr>
                    <w:tcW w:w="$headerLeftW" w:type="dxa"/>
                    $shadeTag
                  </w:tcPr>
                  $leftInfo
                </w:tc>
                $rightPhotoCell
              </w:tr>
            </w:tbl>
            """,
        )

        sb.append(para("", spaceAfter = 80))

        if (data.subjectsOrDomainFocus.trim().isNotEmpty()) {
            sb.append(
                """
                <w:tbl>
                  <w:tblPr>
                    <w:tblW w:w="$CONTENT_WIDTH_TWIPS" w:type="dxa"/>
                    <w:tblBorders>
                      <w:top w:val="single" w:sz="4" w:color="$midTintHex"/>
                      <w:bottom w:val="single" w:sz="4" w:color="$midTintHex"/>
                      <w:left w:val="single" w:sz="18" w:color="$accentHex"/>
                      <w:right w:val="single" w:sz="4" w:color="$midTintHex"/>
                    </w:tblBorders>
                    <w:tblCellMar>
                      <w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/>
                      <w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
                    </w:tblCellMar>
                  </w:tblPr>
                  <w:tr>
                    <w:tc>
                      <w:tcPr>
                        <w:tcW w:w="$CONTENT_WIDTH_TWIPS" w:type="dxa"/>
                        <w:shd w:val="clear" w:color="auto" w:fill="$softTintHex"/>
                      </w:tcPr>
                      ${para(data.subjectsOrDomainFocus.trim(), bold = true, sizeHalfPt = 18, colorHex = accentHex, spaceAfter = 0)}
                    </w:tc>
                  </w:tr>
                </w:tbl>
                """,
            )
            sb.append(para("", spaceAfter = 80))
        }

        if (data.careerObjective.trim().isNotEmpty()) {
            val heading = if (style in setOf("modernCorporate", "minimalistLeader", "corporateAccent")) {
                "EXECUTIVE SUMMARY"
            } else {
                "CAREER OBJECTIVE & PROFILE"
            }
            sb.append(sectionHeadingXml(heading, accentHex, softTintHex, style))
            sb.append(para(data.careerObjective.trim(), sizeHalfPt = 19, justify = true, spaceAfter = 100))
        }

        if (data.experiences.isNotEmpty()) {
            sb.append(sectionHeadingXml("PROFESSIONAL EXPERIENCE", accentHex, softTintHex, style))
            for (exp in data.experiences) {
                sb.append(experienceXml(exp, accentHex, CONTENT_WIDTH_TWIPS))
            }
        }

        if (data.education.isNotEmpty()) {
            sb.append(sectionHeadingXml("ACADEMIC & PROFESSIONAL QUALIFICATIONS", accentHex, softTintHex, style))
            sb.append(educationTableXml(data.education, accentHex, midTintHex, CONTENT_WIDTH_TWIPS))
            sb.append(para("", spaceAfter = 80))
        }

        if (data.skills.isNotEmpty()) {
            sb.append(sectionHeadingXml("CORE COMPETENCIES & SKILLS", accentHex, softTintHex, style))
            sb.append(skillsTableXml(data.skills, accentHex, CONTENT_WIDTH_TWIPS))
            sb.append(para("", spaceAfter = 80))
        }

        if (data.achievements.isNotEmpty()) {
            sb.append(sectionHeadingXml("KEY ACHIEVEMENTS & AWARDS", accentHex, softTintHex, style))
            for (a in data.achievements) sb.append(bulletParaXml(a, accentHex))
            sb.append(para("", spaceAfter = 60))
        }

        if (data.certifications.isNotEmpty()) {
            sb.append(sectionHeadingXml("CERTIFICATIONS & WORKSHOPS", accentHex, softTintHex, style))
            for (c in data.certifications) sb.append(bulletParaXml(c, accentHex))
            sb.append(para("", spaceAfter = 60))
        }

        if (data.personalDetails.showPersonalDetails && data.personalDetails.hasAnyField) {
            sb.append(sectionHeadingXml("PERSONAL DETAILS", accentHex, softTintHex, style))
            sb.append(personalDetailsTableXml(data.personalDetails, softTintHex, midTintHex, CONTENT_WIDTH_TWIPS))
            sb.append(para("", spaceAfter = 80))
        }

        if (data.showDeclaration || data.showDateAndPlace) {
            sb.append(signOffBlockXml(data, accentHex, midTintHex, sigRelId, CONTENT_WIDTH_TWIPS))
        }

        return sb.toString()
    }

    private fun buildTwoColumnBody(
        data: ResumeModel,
        accentHex: String,
        softTintHex: String,
        midTintHex: String,
        fontName: String,
        photoRelId: String?,
        sigRelId: String?,
    ): String {
        val leftW = 3250
        val rightW = CONTENT_WIDTH_TWIPS - leftW
        val leftBuf = StringBuilder()
        val rightBuf = StringBuilder()

        if (data.showPhoto) {
            leftBuf.append(photoCellContent(photoRelId, "FFFFFF", accentHex, true))
            leftBuf.append(para("", spaceAfter = 100))
        }

        leftBuf.append(sidebarHeading("CONTACT"))
        if (data.phone.trim().isNotEmpty()) leftBuf.append(para("Ph: ${data.phone.trim()}", sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
        if (data.email.trim().isNotEmpty()) leftBuf.append(para(data.email.trim(), sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
        if (data.cityState.trim().isNotEmpty()) leftBuf.append(para(data.cityState.trim(), sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
        if (data.fullAddress.trim().isNotEmpty()) leftBuf.append(para(data.fullAddress.trim(), sizeHalfPt = 16, colorHex = "D5E0EB", spaceAfter = 30))
        if (data.linkedInOrWebsite.trim().isNotEmpty()) leftBuf.append(para(data.linkedInOrWebsite.trim(), sizeHalfPt = 16, colorHex = "D5E0EB", spaceAfter = 60))

        if (data.skills.isNotEmpty()) {
            leftBuf.append(para("", spaceAfter = 60))
            leftBuf.append(sidebarHeading("KEY SKILLS"))
            for (s in data.skills) leftBuf.append(para("• $s", sizeHalfPt = 17, colorHex = "F0F4F8", spaceAfter = 35))
        }

        if (data.certifications.isNotEmpty()) {
            leftBuf.append(para("", spaceAfter = 60))
            leftBuf.append(sidebarHeading("CERTIFICATIONS"))
            for (c in data.certifications) leftBuf.append(para("• $c", sizeHalfPt = 17, colorHex = "F0F4F8", spaceAfter = 35))
        }

        if (data.personalDetails.showPersonalDetails && data.personalDetails.hasAnyField) {
            leftBuf.append(para("", spaceAfter = 60))
            leftBuf.append(sidebarHeading("PERSONAL"))
            if (data.personalDetails.dateOfBirth.isNotBlank()) leftBuf.append(para("DOB: ${data.personalDetails.dateOfBirth}", sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
            if (data.personalDetails.languagesKnown.isNotBlank()) leftBuf.append(para("Languages: ${data.personalDetails.languagesKnown}", sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
            if (data.personalDetails.nationality.isNotBlank()) leftBuf.append(para("Nationality: ${data.personalDetails.nationality}", sizeHalfPt = 17, colorHex = "E6EEF5", spaceAfter = 30))
        }

        rightBuf.append(
            para(
                data.fullName.trim().ifEmpty { "CANDIDATE NAME" }.uppercase(),
                bold = true,
                sizeHalfPt = 38,
                colorHex = accentHex,
                fontName = fontName,
                spaceAfter = 30,
            ),
        )
        if (data.postAppliedFor.trim().isNotEmpty()) {
            rightBuf.append(para(data.postAppliedFor.trim(), bold = true, sizeHalfPt = 21, colorHex = "1F242B", spaceAfter = 25))
        }
        if (data.tagline.trim().isNotEmpty()) {
            rightBuf.append(para(data.tagline.trim(), italic = true, sizeHalfPt = 18, colorHex = "525D6A", spaceAfter = 90))
        }
        if (data.subjectsOrDomainFocus.trim().isNotEmpty()) {
            rightBuf.append(para(data.subjectsOrDomainFocus.trim(), bold = true, sizeHalfPt = 18, colorHex = accentHex, spaceAfter = 90))
        }
        if (data.careerObjective.trim().isNotEmpty()) {
            rightBuf.append(sectionHeadingXml("EXECUTIVE SUMMARY", accentHex, softTintHex, "twoColumnSidebar"))
            rightBuf.append(para(data.careerObjective.trim(), sizeHalfPt = 19, justify = true, spaceAfter = 90))
        }
        if (data.experiences.isNotEmpty()) {
            rightBuf.append(sectionHeadingXml("EXPERIENCE", accentHex, softTintHex, "twoColumnSidebar"))
            for (exp in data.experiences) rightBuf.append(experienceXml(exp, accentHex, rightW - 220))
        }
        if (data.education.isNotEmpty()) {
            rightBuf.append(sectionHeadingXml("EDUCATION", accentHex, softTintHex, "twoColumnSidebar"))
            rightBuf.append(educationTableXml(data.education, accentHex, midTintHex, rightW - 220))
            rightBuf.append(para("", spaceAfter = 60))
        }
        if (data.achievements.isNotEmpty()) {
            rightBuf.append(sectionHeadingXml("KEY ACHIEVEMENTS", accentHex, softTintHex, "twoColumnSidebar"))
            for (a in data.achievements) rightBuf.append(bulletParaXml(a, accentHex))
            rightBuf.append(para("", spaceAfter = 60))
        }
        if (data.showDeclaration || data.showDateAndPlace) {
            rightBuf.append(signOffBlockXml(data, accentHex, midTintHex, sigRelId, rightW - 220))
        }

        return """
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="$CONTENT_WIDTH_TWIPS" w:type="dxa"/>
            <w:tblBorders>
              <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
              <w:insideH w:val="none"/><w:insideV w:val="none"/>
            </w:tblBorders>
            <w:tblCellMar>
              <w:top w:w="140" w:type="dxa"/><w:bottom w:w="140" w:type="dxa"/>
              <w:left w:w="140" w:type="dxa"/><w:right w:w="140" w:type="dxa"/>
            </w:tblCellMar>
          </w:tblPr>
          <w:tr>
            <w:tc>
              <w:tcPr>
                <w:tcW w:w="$leftW" w:type="dxa"/>
                <w:shd w:val="clear" w:color="auto" w:fill="$accentHex"/>
              </w:tcPr>
              $leftBuf
            </w:tc>
            <w:tc>
              <w:tcPr><w:tcW w:w="$rightW" w:type="dxa"/></w:tcPr>
              $rightBuf
            </w:tc>
          </w:tr>
        </w:tbl>
        """
    }

    private fun sidebarHeading(title: String): String = """
        <w:p>
          <w:pPr>
            <w:keepNext/>
            <w:spacing w:after="60"/>
            <w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="FFFFFF"/></w:pBdr>
          </w:pPr>
          <w:r>
            <w:rPr><w:b/><w:sz w:val="18"/><w:color w:val="FFFFFF"/></w:rPr>
            <w:t>${esc(title)}</w:t>
          </w:r>
        </w:p>
    """

    private fun photoCellContent(
        photoRelId: String?,
        accentHex: String,
        softTintHex: String,
        darkBackground: Boolean,
    ): String {
        if (photoRelId != null) {
            val cx = 846000
            val cy = 1080000
            return """
            <w:p>
              <w:pPr><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>
              <w:r>
                <w:drawing>
                  <wp:inline distT="0" distB="0" distL="0" distR="0">
                    <wp:extent cx="$cx" cy="$cy"/>
                    <wp:docPr id="1" name="CandidatePhoto"/>
                    <a:graphic>
                      <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                        <pic:pic>
                          <pic:nvPicPr>
                            <pic:cNvPr id="1" name="photo.jpg"/>
                            <pic:cNvPicPr/>
                          </pic:nvPicPr>
                          <pic:blipFill>
                            <a:blip r:embed="$photoRelId"/>
                            <a:stretch><a:fillRect/></a:stretch>
                          </pic:blipFill>
                          <pic:spPr>
                            <a:xfrm><a:off x="0" y="0"/><a:ext cx="$cx" cy="$cy"/></a:xfrm>
                            <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                            <a:ln w="12700"><a:solidFill><a:srgbClr val="$accentHex"/></a:solidFill></a:ln>
                          </pic:spPr>
                        </pic:pic>
                      </a:graphicData>
                    </a:graphic>
                  </wp:inline>
                </w:drawing>
              </w:r>
            </w:p>"""
        }

        val textColor = if (darkBackground) "FFFFFF" else "525D6A"
        return """
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="1550" w:type="dxa"/>
            <w:jc w:val="center"/>
            <w:tblBorders>
              <w:top w:val="dashed" w:sz="6" w:color="$accentHex"/>
              <w:left w:val="dashed" w:sz="6" w:color="$accentHex"/>
              <w:bottom w:val="dashed" w:sz="6" w:color="$accentHex"/>
              <w:right w:val="dashed" w:sz="6" w:color="$accentHex"/>
            </w:tblBorders>
          </w:tblPr>
          <w:tr>
            <w:trPr><w:trHeight w:val="1800" w:hRule="atLeast"/></w:trPr>
            <w:tc>
              <w:tcPr>
                <w:tcW w:w="1550" w:type="dxa"/>
                <w:vAlign w:val="center"/>
                <w:shd w:val="clear" w:color="auto" w:fill="$softTintHex"/>
              </w:tcPr>
              <w:p>
                <w:pPr><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>
                <w:r><w:rPr><w:b/><w:sz w:val="16"/><w:color w:val="$textColor"/></w:rPr><w:t>PASSPORT</w:t></w:r>
              </w:p>
              <w:p>
                <w:pPr><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>
                <w:r><w:rPr><w:b/><w:sz w:val="16"/><w:color w:val="$textColor"/></w:rPr><w:t>PHOTO</w:t></w:r>
              </w:p>
            </w:tc>
          </w:tr>
        </w:tbl>"""
    }

    private fun sectionHeadingXml(
        title: String,
        accentHex: String,
        softTintHex: String,
        style: String,
    ): String {
        val shaded = style == "classicFormal" || style == "comprehensiveBio"
        return """
        <w:p>
          <w:pPr>
            <w:keepNext/>
            <w:spacing w:before="100" w:after="70"/>
            ${if (shaded) """<w:shd w:val="clear" w:color="auto" w:fill="$softTintHex"/>""" else ""}
            <w:pBdr>
              ${if (shaded) """<w:left w:val="single" w:sz="18" w:space="6" w:color="$accentHex"/>""" else """<w:bottom w:val="single" w:sz="8" w:space="3" w:color="$accentHex"/>"""}
            </w:pBdr>
          </w:pPr>
          <w:r>
            <w:rPr><w:b/><w:sz w:val="20"/><w:color w:val="$accentHex"/></w:rPr>
            <w:t>${esc(title)}</w:t>
          </w:r>
        </w:p>
        """
    }

    private fun experienceXml(exp: ExperienceEntry, accentHex: String, widthTwips: Int): String {
        val period = listOf(exp.startDate.trim(), exp.endDate.trim())
            .filter { it.isNotEmpty() }
            .joinToString(" – ")
        val orgLine = listOf(exp.organization.trim(), exp.location.trim())
            .filter { it.isNotEmpty() }
            .joinToString(", ")

        val leftW = (widthTwips * 0.72).toInt()
        val rightW = widthTwips - leftW
        val sb = StringBuilder()

        sb.append(
            """
            <w:tbl>
              <w:tblPr>
                <w:tblW w:w="$widthTwips" w:type="dxa"/>
                <w:tblBorders>
                  <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
                  <w:insideH w:val="none"/><w:insideV w:val="none"/>
                </w:tblBorders>
                <w:tblCellMar>
                  <w:top w:w="20" w:type="dxa"/><w:bottom w:w="10" w:type="dxa"/>
                  <w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/>
                </w:tblCellMar>
              </w:tblPr>
              <w:tr>
                <w:tc>
                  <w:tcPr><w:tcW w:w="$leftW" w:type="dxa"/></w:tcPr>
                  ${para(exp.jobTitle.trim().ifEmpty { "Role" }, bold = true, sizeHalfPt = 20, keepNext = true, spaceAfter = 10)}
                </w:tc>
                <w:tc>
                  <w:tcPr><w:tcW w:w="$rightW" w:type="dxa"/></w:tcPr>
                  ${para(period, bold = true, sizeHalfPt = 18, colorHex = accentHex, rightAlign = true, keepNext = true, spaceAfter = 10)}
                </w:tc>
              </w:tr>
            </w:tbl>
            """,
        )

        if (orgLine.isNotEmpty()) {
            sb.append(para(orgLine, italic = true, sizeHalfPt = 18, colorHex = "525D6A", keepNext = exp.bullets.isNotEmpty(), spaceAfter = 30))
        }
        for (b in exp.bullets) sb.append(bulletParaXml(b, accentHex))
        sb.append(para("", spaceAfter = 40))
        return sb.toString()
    }

    private fun educationTableXml(
        list: List<EducationEntry>,
        accentHex: String,
        borderHex: String,
        totalWidth: Int,
    ): String {
        val w0 = (totalWidth * 0.25).toInt()
        val w1 = (totalWidth * 0.26).toInt()
        val w2 = (totalWidth * 0.23).toInt()
        val w3 = (totalWidth * 0.10).toInt()
        val w4 = totalWidth - (w0 + w1 + w2 + w3)
        val widths = intArrayOf(w0, w1, w2, w3, w4)
        val headers = listOf("Degree / Qualification", "Institution", "Board / University", "Year", "Score / Div")

        fun rowXml(cells: List<String>, isHeader: Boolean): String {
            val row = StringBuilder("<w:tr>")
            for (i in 0..4) {
                val shade = if (isHeader) """<w:shd w:val="clear" w:color="auto" w:fill="$accentHex"/>""" else ""
                row.append(
                    """
                    <w:tc>
                      <w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>$shade</w:tcPr>
                      ${para(cells[i], bold = isHeader || i == 0, sizeHalfPt = 17, colorHex = if (isHeader) "FFFFFF" else "1F242B", spaceAfter = 10)}
                    </w:tc>
                    """,
                )
            }
            row.append("</w:tr>")
            return row.toString()
        }

        val rows = StringBuilder(rowXml(headers, true))
        for (e in list) {
            rows.append(rowXml(listOf(e.degree, e.institution, e.boardOrUniversity, e.year, e.scoreOrDivision), false))
        }

        return """
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="$totalWidth" w:type="dxa"/>
            <w:tblBorders>
              <w:top w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:left w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:bottom w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:right w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:insideH w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:insideV w:val="single" w:sz="4" w:color="$borderHex"/>
            </w:tblBorders>
            <w:tblCellMar>
              <w:top w:w="55" w:type="dxa"/><w:bottom w:w="55" w:type="dxa"/>
              <w:left w:w="75" w:type="dxa"/><w:right w:w="75" w:type="dxa"/>
            </w:tblCellMar>
          </w:tblPr>
          $rows
        </w:tbl>
        """
    }

    private fun skillsTableXml(skills: List<String>, accentHex: String, totalWidth: Int): String {
        val half = (skills.size + 1) / 2
        val left = skills.take(half)
        val right = skills.drop(half)
        val colW = totalWidth / 2

        return """
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="$totalWidth" w:type="dxa"/>
            <w:tblBorders>
              <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
              <w:insideH w:val="none"/><w:insideV w:val="none"/>
            </w:tblBorders>
          </w:tblPr>
          <w:tr>
            <w:tc>
              <w:tcPr><w:tcW w:w="$colW" w:type="dxa"/></w:tcPr>
              ${left.joinToString("") { bulletParaXml(it, accentHex) }}
            </w:tc>
            <w:tc>
              <w:tcPr><w:tcW w:w="${totalWidth - colW}" w:type="dxa"/></w:tcPr>
              ${if (right.isEmpty()) para("") else right.joinToString("") { bulletParaXml(it, accentHex) }}
            </w:tc>
          </w:tr>
        </w:tbl>
        """
    }

    private fun personalDetailsTableXml(
        p: PersonalDetails,
        softTintHex: String,
        borderHex: String,
        totalWidth: Int,
    ): String {
        val rows = mutableListOf<Pair<String, String>>()
        if (p.fatherOrSpouseName.isNotBlank()) rows.add("Father's / Spouse's Name" to p.fatherOrSpouseName.trim())
        if (p.dateOfBirth.isNotBlank()) rows.add("Date of Birth" to p.dateOfBirth.trim())
        if (p.gender.isNotBlank()) rows.add("Gender" to p.gender.trim())
        if (p.maritalStatus.isNotBlank()) rows.add("Marital Status" to p.maritalStatus.trim())
        if (p.nationality.isNotBlank()) rows.add("Nationality" to p.nationality.trim())
        if (p.languagesKnown.isNotBlank()) rows.add("Languages Known" to p.languagesKnown.trim())

        val kW = (totalWidth * 0.35).toInt()
        val vW = totalWidth - kW
        val rowsXml = rows.joinToString("") { (k, v) ->
            """
            <w:tr>
              <w:tc>
                <w:tcPr>
                  <w:tcW w:w="$kW" w:type="dxa"/>
                  <w:shd w:val="clear" w:color="auto" w:fill="$softTintHex"/>
                </w:tcPr>
                ${para(k, bold = true, sizeHalfPt = 18, spaceAfter = 10)}
              </w:tc>
              <w:tc>
                <w:tcPr><w:tcW w:w="$vW" w:type="dxa"/></w:tcPr>
                ${para(v, sizeHalfPt = 18, spaceAfter = 10)}
              </w:tc>
            </w:tr>
            """
        }

        return """
        <w:tbl>
          <w:tblPr>
            <w:tblW w:w="$totalWidth" w:type="dxa"/>
            <w:tblBorders>
              <w:top w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:left w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:bottom w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:right w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:insideH w:val="single" w:sz="4" w:color="$borderHex"/>
              <w:insideV w:val="single" w:sz="4" w:color="$borderHex"/>
            </w:tblBorders>
            <w:tblCellMar>
              <w:top w:w="50" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/>
              <w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/>
            </w:tblCellMar>
          </w:tblPr>
          $rowsXml
        </w:tbl>
        """
    }

    private fun signOffBlockXml(
        data: ResumeModel,
        accentHex: String,
        borderHex: String,
        sigRelId: String?,
        totalWidth: Int,
    ): String {
        val sb = StringBuilder()
        val placeValue = data.effectivePlace.ifEmpty { "________________" }

        if (data.showDeclaration && data.declarationText.trim().isNotEmpty()) {
            sb.append(
                """
                <w:p>
                  <w:pPr>
                    <w:keepNext/>
                    <w:spacing w:before="120" w:after="40"/>
                    <w:pBdr><w:top w:val="single" w:sz="6" w:space="6" w:color="$borderHex"/></w:pBdr>
                  </w:pPr>
                  <w:r>
                    <w:rPr><w:b/><w:sz w:val="18"/><w:color w:val="$accentHex"/></w:rPr>
                    <w:t>DECLARATION</w:t>
                  </w:r>
                </w:p>
                """,
            )
            sb.append(
                para(
                    data.declarationText.trim(),
                    italic = true,
                    sizeHalfPt = 18,
                    keepNext = data.showDateAndPlace,
                    spaceAfter = 140,
                ),
            )
        }

        if (data.showDateAndPlace) {
            val leftW = (totalWidth * 0.55).toInt()
            val rightW = totalWidth - leftW
            val sigGraphic = if (sigRelId != null) {
                """
                <w:p>
                  <w:pPr><w:jc w:val="right"/><w:spacing w:after="20"/></w:pPr>
                  <w:r>
                    <w:drawing>
                      <wp:inline distT="0" distB="0" distL="0" distR="0">
                        <wp:extent cx="900000" cy="300000"/>
                        <wp:docPr id="2" name="CandidateSignature"/>
                        <a:graphic>
                          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                            <pic:pic>
                              <pic:nvPicPr><pic:cNvPr id="2" name="signature.png"/><pic:cNvPicPr/></pic:nvPicPr>
                              <pic:blipFill><a:blip r:embed="$sigRelId"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                              <pic:spPr>
                                <a:xfrm><a:off x="0" y="0"/><a:ext cx="900000" cy="300000"/></a:xfrm>
                                <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                              </pic:spPr>
                            </pic:pic>
                          </a:graphicData>
                        </a:graphic>
                      </wp:inline>
                    </w:drawing>
                  </w:r>
                </w:p>
                """
            } else {
                para("", spaceAfter = 180)
            }

            sb.append(
                """
                <w:tbl>
                  <w:tblPr>
                    <w:tblW w:w="$totalWidth" w:type="dxa"/>
                    <w:tblBorders>
                      <w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
                      <w:insideH w:val="none"/><w:insideV w:val="none"/>
                    </w:tblBorders>
                  </w:tblPr>
                  <w:tr>
                    <w:trPr><w:cantSplit/></w:trPr>
                    <w:tc>
                      <w:tcPr><w:tcW w:w="$leftW" w:type="dxa"/><w:vAlign w:val="bottom"/></w:tcPr>
                      ${para("Date: ${data.effectiveDate}", bold = true, sizeHalfPt = 19, spaceAfter = 40)}
                      ${para("Place: $placeValue", bold = true, sizeHalfPt = 19, spaceAfter = 0)}
                    </w:tc>
                    <w:tc>
                      <w:tcPr><w:tcW w:w="$rightW" w:type="dxa"/><w:vAlign w:val="bottom"/></w:tcPr>
                      $sigGraphic
                      ${para("____________________________", sizeHalfPt = 16, colorHex = "525D6A", rightAlign = true, spaceAfter = 20)}
                      ${para(data.effectiveSignatureName, bold = true, sizeHalfPt = 19, rightAlign = true, spaceAfter = 15)}
                      ${para("(Signature)", sizeHalfPt = 16, colorHex = "525D6A", rightAlign = true, spaceAfter = 0)}
                    </w:tc>
                  </w:tr>
                </w:tbl>
                """,
            )
        }
        return sb.toString()
    }

    private fun bulletParaXml(text: String, accentHex: String): String = """
        <w:p>
          <w:pPr>
            <w:ind w:left="260" w:hanging="160"/>
            <w:spacing w:after="45" w:line="250" w:lineRule="auto"/>
          </w:pPr>
          <w:r>
            <w:rPr><w:b/><w:sz w:val="18"/><w:color w:val="$accentHex"/></w:rPr>
            <w:t xml:space="preserve">•  </w:t>
          </w:r>
          <w:r>
            <w:rPr><w:sz w:val="18"/><w:color w:val="1F242B"/></w:rPr>
            <w:t>${esc(text.trim())}</w:t>
          </w:r>
        </w:p>
    """

    private fun para(
        text: String,
        bold: Boolean = false,
        italic: Boolean = false,
        sizeHalfPt: Int = 19,
        colorHex: String = "1F242B",
        fontName: String? = null,
        justify: Boolean = false,
        rightAlign: Boolean = false,
        keepNext: Boolean = false,
        spaceAfter: Int = 50,
    ): String {
        val jc = when {
            rightAlign -> """<w:jc w:val="right"/>"""
            justify -> """<w:jc w:val="both"/>"""
            else -> ""
        }
        val fontTag = if (fontName != null) {
            """<w:rFonts w:ascii="$fontName" w:hAnsi="$fontName" w:cs="$fontName"/>"""
        } else {
            ""
        }
        return """
        <w:p>
          <w:pPr>
            ${if (keepNext) "<w:keepNext/>" else ""}
            $jc
            <w:spacing w:after="$spaceAfter" w:line="250" w:lineRule="auto"/>
          </w:pPr>
          <w:r>
            <w:rPr>
              $fontTag
              ${if (bold) "<w:b/>" else ""}
              ${if (italic) "<w:i/>" else ""}
              <w:sz w:val="$sizeHalfPt"/>
              <w:szCs w:val="$sizeHalfPt"/>
              <w:color w:val="$colorHex"/>
            </w:rPr>
            <w:t xml:space="preserve">${esc(text)}</w:t>
          </w:r>
        </w:p>
        """
    }

    private fun tintHex(hex: String, factorToWhite: Double): String {
        val rgb = hex.toIntOrNull(16) ?: 0x1B365D
        val r = (rgb shr 16) and 0xFF
        val g = (rgb shr 8) and 0xFF
        val b = rgb and 0xFF
        val nr = (r + (255 - r) * factorToWhite).toInt().coerceIn(0, 255)
        val ng = (g + (255 - g) * factorToWhite).toInt().coerceIn(0, 255)
        val nb = (b + (255 - b) * factorToWhite).toInt().coerceIn(0, 255)
        return "%02X%02X%02X".format(nr, ng, nb)
    }

    private fun esc(input: String): String {
        val cleaned = buildString(input.length) {
            for (ch in input) {
                val code = ch.code
                if (code == 0x09 || code == 0x0A || code == 0x0D || code >= 0x20) {
                    append(ch)
                }
            }
        }
        return cleaned
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&apos;")
    }
}
