# A build's bundle signed with this Mac's stable identity (make-dev-signing.sh), so macOS keeps its permission answers across
# builds. Run after each bundle's build:
#   add_custom_command(TARGET <bundle target> POST_BUILD
#     COMMAND ${CMAKE_COMMAND} -DBUNDLE=$<TARGET_BUNDLE_DIR:<bundle target>> -P ${CMAKE_SOURCE_DIR}/.claude/tools/sign-dev.cmake)
# -DIDENTITY=<name> names another identity. With none on the machine it does nothing and the bundle keeps its ad-hoc signature.
if(NOT DEFINED IDENTITY)
    set(IDENTITY "Local Dev Signing")
endif()
if(NOT CMAKE_HOST_APPLE OR NOT EXISTS "${BUNDLE}")
    return()
endif()
execute_process(COMMAND security find-identity -v -p codesigning OUTPUT_VARIABLE identities ERROR_QUIET)
string(FIND "${identities}" "\"${IDENTITY}\"" found)
if(found EQUAL -1)
    return()
endif()
execute_process(COMMAND codesign --force --deep --sign "${IDENTITY}" "${BUNDLE}" RESULT_VARIABLE result)
if(NOT result EQUAL 0)
    message(FATAL_ERROR "sign-dev: codesign with \"${IDENTITY}\" failed for ${BUNDLE}")
endif()
