package com.offlineresume.pro

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ExperienceEntry(
    val id: String,
    val jobTitle: String,
    val organization: String,
    val location: String,
    val startDate: String,
    val endDate: String,
    val bullets: List<String>,
)

data class EducationEntry(
    val id: String,
    val degree: String,
    val institution: String,
    val boardOrUniversity: String,
    val year: String,
    val scoreOrDivision: String,
)

data class PersonalDetails(
    val showPersonalDetails: Boolean,
    val dateOfBirth: String,
    val gender: String,
    val nationality: String,
    val maritalStatus: String,
    val languagesKnown: String,
    val fatherOrSpouseName: String,
) {
    val hasAnyField: Boolean
        get() = dateOfBirth.isNotBlank() ||
            gender.isNotBlank() ||
            nationality.isNotBlank() ||
            maritalStatus.isNotBlank() ||
            languagesKnown.isNotBlank() ||
            fatherOrSpouseName.isNotBlank()
}

data class ResumeModel(
    val id: String,
    val profileTitle: String,
    val rolePresetId: String,
    val templateStyle: String,
    val accentColorHex: String,
    val fullName: String,
    val postAppliedFor: String,
    val tagline: String,
    val phone: String,
    val email: String,
    val cityState: String,
    val fullAddress: String,
    val linkedInOrWebsite: String,
    val photoBase64: String?,
    val showPhoto: Boolean,
    val photoShape: String,
    val subjectsOrDomainFocus: String,
    val careerObjective: String,
    val experiences: List<ExperienceEntry>,
    val education: List<EducationEntry>,
    val skills: List<String>,
    val achievements: List<String>,
    val certifications: List<String>,
    val personalDetails: PersonalDetails,
    val showDeclaration: Boolean,
    val declarationText: String,
    val showDateAndPlace: Boolean,
    val resumeDate: String,
    val resumePlace: String,
    val signatureName: String,
    val signatureBase64: String?,
) {
    val effectiveDate: String
        get() = resumeDate.trim().ifEmpty {
            SimpleDateFormat("dd MMM yyyy", Locale.ENGLISH).format(Date())
        }

    val effectivePlace: String
        get() = resumePlace.trim().ifEmpty { cityState.trim() }

    val effectiveSignatureName: String
        get() = signatureName.trim().ifEmpty {
            fullName.trim().ifEmpty { "Candidate Signature" }
        }

    val useSerifFont: Boolean
        get() = templateStyle in setOf(
            "academicExecutive",
            "classicFormal",
            "educatorTable",
            "comprehensiveBio",
        )

    companion object {
        const val DEFAULT_DECLARATION =
            "I hereby declare that all the information furnished above is true, complete, and correct to the best of my knowledge and belief."

        fun fromJson(rawJson: String): ResumeModel {
            val j = JSONObject(rawJson)

            fun str(key: String, def: String = ""): String =
                if (j.has(key) && !j.isNull(key)) j.optString(key, def) else def

            fun strList(key: String): List<String> {
                val arr = j.optJSONArray(key) ?: return emptyList()
                val out = mutableListOf<String>()
                for (i in 0 until arr.length()) {
                    val v = arr.optString(i, "").trim()
                    if (v.isNotEmpty()) out.add(v)
                }
                return out
            }

            val expArr = j.optJSONArray("experiences") ?: JSONArray()
            val experiences = mutableListOf<ExperienceEntry>()
            for (i in 0 until expArr.length()) {
                val o = expArr.optJSONObject(i) ?: continue
                val bArr = o.optJSONArray("bullets") ?: JSONArray()
                val bullets = mutableListOf<String>()
                for (k in 0 until bArr.length()) {
                    val b = bArr.optString(k, "").trim()
                    if (b.isNotEmpty()) bullets.add(b)
                }
                experiences.add(
                    ExperienceEntry(
                        id = o.optString("id", "exp_$i"),
                        jobTitle = o.optString("jobTitle", ""),
                        organization = o.optString("organization", ""),
                        location = o.optString("location", ""),
                        startDate = o.optString("startDate", ""),
                        endDate = o.optString("endDate", ""),
                        bullets = bullets,
                    ),
                )
            }

            val eduArr = j.optJSONArray("education") ?: JSONArray()
            val education = mutableListOf<EducationEntry>()
            for (i in 0 until eduArr.length()) {
                val o = eduArr.optJSONObject(i) ?: continue
                education.add(
                    EducationEntry(
                        id = o.optString("id", "edu_$i"),
                        degree = o.optString("degree", ""),
                        institution = o.optString("institution", ""),
                        boardOrUniversity = o.optString("boardOrUniversity", ""),
                        year = o.optString("year", ""),
                        scoreOrDivision = o.optString("scoreOrDivision", ""),
                    ),
                )
            }

            val pdObj = j.optJSONObject("personalDetails") ?: JSONObject()
            val personal = PersonalDetails(
                showPersonalDetails = pdObj.optBoolean("showPersonalDetails", false),
                dateOfBirth = pdObj.optString("dateOfBirth", ""),
                gender = pdObj.optString("gender", ""),
                nationality = pdObj.optString("nationality", "Indian"),
                maritalStatus = pdObj.optString("maritalStatus", ""),
                languagesKnown = pdObj.optString("languagesKnown", ""),
                fatherOrSpouseName = pdObj.optString("fatherOrSpouseName", ""),
            )

            val rawHex = str("accentColorHex", "#1B365D")
                .removePrefix("#")
                .uppercase(Locale.ROOT)
                .let { if (it.length == 6) it else "1B365D" }

            return ResumeModel(
                id = str("id", "resume_1"),
                profileTitle = str("profileTitle", "My Resume"),
                rolePresetId = str("rolePresetId", "school_principal"),
                templateStyle = str("templateStyle", "academicExecutive"),
                accentColorHex = rawHex,
                fullName = str("fullName"),
                postAppliedFor = str("postAppliedFor"),
                tagline = str("tagline"),
                phone = str("phone"),
                email = str("email"),
                cityState = str("cityState"),
                fullAddress = str("fullAddress"),
                linkedInOrWebsite = str("linkedInOrWebsite"),
                photoBase64 = str("photoBase64").ifBlank { null },
                showPhoto = j.optBoolean("showPhoto", true),
                photoShape = str("photoShape", "rectangle"),
                subjectsOrDomainFocus = str("subjectsOrDomainFocus"),
                careerObjective = str("careerObjective"),
                experiences = experiences,
                education = education,
                skills = strList("skills"),
                achievements = strList("achievements"),
                certifications = strList("certifications"),
                personalDetails = personal,
                showDeclaration = j.optBoolean("showDeclaration", true),
                declarationText = str("declarationText", DEFAULT_DECLARATION),
                showDateAndPlace = j.optBoolean("showDateAndPlace", true),
                resumeDate = str("resumeDate"),
                resumePlace = str("resumePlace"),
                signatureName = str("signatureName"),
                signatureBase64 = str("signatureBase64").ifBlank { null },
            )
        }

        fun decodeBase64(input: String?): ByteArray? {
            if (input.isNullOrBlank()) return null
            val cleaned = input.substringAfter("base64,", input)
                .replace("\n", "")
                .replace("\r", "")
                .replace(" ", "")
            if (cleaned.isEmpty()) return null
            return decodeBase64Pure(cleaned)
        }

        private fun decodeBase64Pure(s: String): ByteArray? {
            val out = ByteArrayOutputStream((s.length * 3) / 4)
            var buffer = 0
            var bits = 0
            for (ch in s) {
                val v = when (ch) {
                    in 'A'..'Z' -> ch.code - 'A'.code
                    in 'a'..'z' -> ch.code - 'a'.code + 26
                    in '0'..'9' -> ch.code - '0'.code + 52
                    '+' -> 62
                    '/' -> 63
                    '=' -> break
                    else -> return null
                }
                buffer = (buffer shl 6) or v
                bits += 6
                if (bits >= 8) {
                    bits -= 8
                    out.write((buffer shr bits) and 0xFF)
                }
            }
            return out.toByteArray()
        }
    }
}
