import firebase from "firebase/compat/app"
import "firebase/compat/auth"
import React, { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { FIREBASE_CONFIG } from "../../../../../config"
import { throttle } from "../../../../../utils/function"
import { joinLobbyRoom } from "../../../game/lobby-logic"
import { useAppDispatch, useAppSelector } from "../../../hooks"
import { logIn, logOut } from "../../../stores/NetworkStore"
//import AnonymousButton from "./anonymous-button"
import { StyledFirebaseAuth } from "./styled-firebase-auth"

import "firebaseui/dist/firebaseui.css"
import "./login.css"

export default function Login() {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const uid = useAppSelector((state) => state.network.uid)
  const displayName = useAppSelector((state) => state.network.displayName)
  const email = useAppSelector((state) => state.network.email)
  const [prejoining, setPrejoining] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const preJoinLobby = throttle(async function prejoin() {
    setPrejoining(true)
    return joinLobbyRoom(dispatch, navigate)
      .then(() => navigate("/lobby"))
      .catch(() => setPrejoining(false))
  }, 1000)

  const uiConfig = {
    // Popup signin flow rather than Navigate flow.
    signInFlow: "popup",
    // We will display Google and Facebook as auth providers.
    signInSuccessUrl: window.location.href + "lobby",
    signInOptions: [
      firebase.auth.GoogleAuthProvider.PROVIDER_ID,
      {
        provider: firebase.auth.EmailAuthProvider.PROVIDER_ID,
        requireDisplayName: true
      },
      firebase.auth.TwitterAuthProvider.PROVIDER_ID
    ],
    callbacks: {
      // Avoid Navigates after sign-in.
      signInSuccessWithAuthResult: () => true
    }
  }

  // Initialize Firebase
  if (!firebase.apps.length) {
    try {
      // Only initialize if we have valid Firebase config
      if (FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId) {
        firebase.initializeApp(FIREBASE_CONFIG)
      } else {
        console.warn("Firebase configuration is missing. Some features may not work.")
      }
    } catch (error) {
      console.error("Failed to initialize Firebase:", error)
    }
  }

  useEffect(() => {
    try {
      if (firebase.apps.length > 0) {
        firebase.auth().onAuthStateChanged((u) => {
          if (u) {
            dispatch(logIn(u))
          }
        })
      }
    } catch (error) {
      console.error("Firebase auth error:", error)
    }
  })

  if (!uid) {
    // Check if Firebase is properly initialized
    if (!FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.projectId || firebase.apps.length === 0) {
      return (
        <div id="play-panel">
          <div style={{ padding: "20px", textAlign: "center" }}>
            <p style={{ color: "#ff6b6b", marginBottom: "10px" }}>
              {t("firebase_not_configured") || "Firebase authentication is not configured."}
            </p>
            <p style={{ color: "#666", fontSize: "14px" }}>
              {t("firebase_config_required") || "Please configure Firebase in .env file to enable login."}
            </p>
            <p style={{ color: "#999", fontSize: "12px", marginTop: "10px" }}>
              {t("firebase_config_help") || "See README.md for setup instructions."}
            </p>
          </div>
        </div>
      )
    }
    return (
      <div id="play-panel">
        <StyledFirebaseAuth
          uiConfig={uiConfig}
          firebaseAuth={firebase.auth()}
        />
        {/* <AnonymousButton /> */}
      </div>
    )
  } else {
    return (
      <div id="play-panel">
        <p>
          {t("authenticated_as")}:{" "}
          <span title={`${displayName}${email ? ` (${email})` : ""}`}>
            {t("hover_to_reveal")}
          </span>
        </p>
        <ul className="actions">
          <li>
            <button
              className="bubbly green"
              onClick={preJoinLobby}
              disabled={prejoining}
            >
              {prejoining ? t("connecting") : t("join_lobby")}
            </button>
          </li>
          <li>
            <button
              className="bubbly red"
              disabled={prejoining || loggingOut}
              onClick={async () => {
                setLoggingOut(true)
                try {
                  await firebase.auth().signOut()
                  dispatch(logOut())
                } finally {
                  setLoggingOut(false)
                }
              }}
            >
              {loggingOut ? t("signing_out") : t("sign_out")}
            </button>
          </li>
        </ul>
      </div>
    )
  }
}
